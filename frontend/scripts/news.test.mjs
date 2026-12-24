import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shouldSnapshot, directRoutes } from './routes.mjs';
import { handle } from './articles.mjs';
import { refresh } from '../../news-refresh/index.mjs';
import { exportExperience } from './experience.mjs';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('a rolling window of 4000 articles fits the Pages route limits', () => {
  assert.ok(shouldSnapshot('new-post', 3999));
  assert.ok(!shouldSnapshot('older-post', 4000));
  assert.ok(!shouldSnapshot('../admin', 0));
  const rules = directRoutes({ include: ['/*'], exclude: ['/robots.txt'] }, [
    '/cn/articles/' + 'a'.repeat(100), '/admin', ...Array.from({ length: 4000 }, (_, i) => '/articles/news-' + i),
  ]);
  assert.equal(rules.exclude.length, 99);
  assert.ok(rules.exclude.includes('/articles/news-0'));
  assert.ok(rules.exclude.every(path => path.length <= 100 && path !== '/admin'));
});

test('archive uses assets and forwards neither query nor credentials', async () => {
  const req = new Request('https://example.org/cn/articles/post?ref=test', { headers: { Cookie: 'test' } });
  const env = { ASSETS: { fetch(request) {
    assert.equal(request.url, 'https://example.org/cn/articles/post');
    assert.equal(request.headers.has('Cookie'), false);
    return new Response('article');
  } } };
  const result = await handle(req, env, {}, new Set(['/cn/articles/post']), {});
  assert.equal(await result.text(), 'article');
});

test('only successful anonymous HTML from live fallback enters the edge cache', async t => {
  const writes = [];
  globalThis.caches = { default: { match: async () => undefined, put: async req => writes.push(req.url) } };
  t.after(() => { delete globalThis.caches; });
  for (const [route, status] of [['/admin', 200], ['/articles/new', 200], ['/articles/removed', 404], ['/articles/error', 503]]) {
    const req = new Request('https://example.org' + route);
    const res = await handle(req, {}, { waitUntil() {} }, new Set(), {
      fetch: () => new Response('test', { status, headers: { 'Content-Type': 'text/html' } }),
    });
    assert.equal(res.status, status);
  }
  assert.deepEqual(writes, ['https://example.org/articles/new']);
});

test('refresh only posts the secret hook on changed news; fails closed', async () => {
  const previous = { count: 100, lastUpdate: '2026-12-21' };
  let calls = 0;
  const http = async (url, init) => {
    if (init.method !== 'POST') return Response.json(previous);
    assert.equal(url, 'deploy');
    assert.equal(init.redirect, 'manual');
    calls++;
    return new Response();
  };
  const run = state => refresh({ DEPLOY_HOOK: 'deploy', DB: { prepare: () => ({ first: async () => state }) } }, http);
  assert.equal(await run(previous), false);
  assert.equal(await run({ ...previous, count: 101 }), true);
  assert.equal(await run({ ...previous, count: 99 }), true);
  assert.equal(await run({ ...previous, lastUpdate: '2026-12-22' }), true);
  await assert.rejects(run(null));
  await assert.rejects(refresh({}, async () => new Response(null, { status: 503 })));
  assert.equal(calls, 3);
});

test('refresh rejects a redirect instead of following it or reporting a deployment', async () => {
  const env = {
    DEPLOY_HOOK: 'https://example.invalid/deploy',
    DB: { prepare: () => ({ first: async () => ({ count: 2, lastUpdate: 'new' }) }) },
  };
  const http = async (url, init) => {
    if (init.method !== 'POST') return Response.json({ count: 1, lastUpdate: 'old' });
    assert.equal(init.redirect, 'manual');
    return Response.redirect('https://example.invalid/other', 307);
  };
  await assert.rejects(refresh(env, http), /Deploy hook failed: 307/);
});

test('experience snapshots preserve parent, order, language and legacy empty slug', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'experience-snapshot-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const base = { category: { slug: 'site-experience' }, updated_at: '2026-12-24', display_date: '2026-12-24', content: '<p>Example</p>', title: 'Note' };
  const parent = { ...base, id: 1, slug: 'old-note', language: 'zh-CN', sort_order: 1 };
  const child = { ...base, id: 2, slug: '', language: 'zh-CN', parent_id: 1, sort_order: -1 };
  const en = { ...base, id: 3, slug: 'old-note-en', language: 'en', translation_of: 1 };
  await exportExperience(async n => ({ items: n === 1 ? [parent, child] : [en], total_items: 3, total_pages: 2 }), directory);
  const read = async file => JSON.parse(await readFile(join(directory, file), 'utf8'));
  const zh = await read('experience-data/zh-CN/index.json');
  assert.equal(zh.items.length, 2);
  assert.equal(zh.items[1].parent_id, 1);
  assert.equal(zh.items[1].sort_order, -1);
  assert.equal(zh.items[1].slug, '');
  assert.equal('content' in zh.items[0], false);
  assert.equal((await read('experience-data/zh-CN/2.json')).content, base.content);
  assert.equal((await read('experience-data/en/3.json')).translations[0].slug, parent.slug);
  const index = await read('experience-index.json');
  assert.equal(index.length, 3);
  assert.equal(index.find(a => a.id === 2).snapshot, false);
  assert.equal((await read('1.json')).content, base.content);
  await assert.rejects(exportExperience(async () => ({ items: [parent], total_items: 2, total_pages: 1 }), directory), /changed during export/);
  const routes = directRoutes({ include: ['/*'], exclude: [] }, Array.from({ length: 200 }, (_, i) => '/articles/post-' + i), ['/experience-data/*', '/experience', '/cn/experience']);
  assert.equal(routes.exclude.length, 99);
  assert.ok(routes.exclude.includes('/experience-data/*'));
  assert.ok(routes.exclude.includes('/experience'));
  assert.ok(routes.exclude.includes('/cn/experience'));
});

test('experience edits, additions and deletion trigger the same refresh', async () => {
  const previous = { count: 100, lastUpdate: '2026-12-21', experienceCount: 12, experienceLastUpdate: '2026-12-24' };
  let posts = 0;
  const run = state => refresh({ DEPLOY_HOOK: 'deploy', DB: { prepare: () => ({ first: async () => state }) } }, async (url, init) => {
    if (init.method !== 'POST') return Response.json(previous);
    posts++;
    return new Response();
  });
  assert.equal(await run(previous), false);
  assert.equal(await run({ ...previous, experienceCount: 13 }), true);
  assert.equal(await run({ ...previous, experienceCount: 11 }), true);
  assert.equal(await run({ ...previous, experienceLastUpdate: '2026-12-25' }), true);
  assert.equal(posts, 3);
});
