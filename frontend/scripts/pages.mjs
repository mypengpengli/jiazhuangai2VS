import { execFileSync } from 'node:child_process';
import { copyFile, readFile, writeFile, mkdir, rename, appendFile } from 'node:fs/promises';
import { join } from 'node:path';
import { directRoutes } from './routes.mjs';

const output = '.vercel/output/static';
const worker = join(output, '_worker.js');
const readJSON = async file => JSON.parse(await readFile(file, 'utf8'));
const news = await readJSON('.news/index.json');

execFileSync(process.execPath, ['node_modules/@cloudflare/next-on-pages/dist/index.js'], {
  stdio: 'inherit', env: { ...process.env, NEWS_SNAPSHOT: '1' },
});

// Keep the original Next routes for new slugs published between builds. Use
// ordinary HTML navigation to snapshots, not the RSC payload of /edition/:id.
const paths = [];
for (const prefix of ['', 'cn/']) await mkdir(join(output, prefix, 'articles'), { recursive: true });
for (const { id, slug, language } of news) {
  if (!/^[\w-]+$/.test(slug)) continue;
  const prefix = language === 'en' ? '' : 'cn/';
  const route = '/' + prefix + 'articles/' + slug;
  await copyFile(join('.next/server/app', prefix, 'edition', id + '.html'), join(output, route + '.html'));
  paths.push(route);
}
const routesFile = join(output, '_routes.json');
const routes = directRoutes(await readJSON(routesFile), paths);
await writeFile(routesFile, JSON.stringify(routes));
await appendFile(join(output, '_headers'), '\n/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  Permissions-Policy: camera=(), microphone=(), geolocation=()\n  Strict-Transport-Security: max-age=31536000; includeSubDomains; preload\n  Content-Security-Policy: frame-ancestors \'self\' https://adsense.google.com https://*.google.com\n');

await rename(join(worker, 'index.js'), join(worker, 'next.js'));
await writeFile(join(worker, 'index.js'), `import next from './next.js';
import { handle } from './articles.js';
const snapshots = new Set(${JSON.stringify(paths)});
export default { fetch: (req, env, ctx) => handle(req, env, ctx, snapshots, next) };
`);
await copyFile('scripts/articles.mjs', join(worker, 'articles.js'));
console.log('Published', paths.length, 'static news pages;', routes.exclude.length, 'direct asset rules.');
