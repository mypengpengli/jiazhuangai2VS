import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { shouldSnapshot } from './routes.mjs';

// Separate collection: keep the news index and its version contract unchanged.
export async function exportExperience(getPage, directory) {
  const first = await getPage(1);
  const records = [...first.items];
  for (let n = 2; n <= first.total_pages; n++) records.push(...(await getPage(n)).items);
  if (records.length !== first.total_items || new Set(records.map(a => a.id)).size !== records.length) {
    throw new Error('Experience feed changed during export. Retry the build.');
  }
  const byId = new Map(records.map(a => [a.id, a]));
  for (const a of records) {
    if (!Number.isSafeInteger(a.id) || a.id <= 0 || typeof a.slug !== 'string' ||
        !['en', 'zh-CN'].includes(a.language) || a.category?.slug !== 'site-experience') {
      throw new Error('Invalid experience document: ' + a.id);
    }
    const source = byId.get(a.translation_of);
    if (source) {
      a.translations = [{ language: source.language, slug: source.slug }];
      source.translations = [{ language: a.language, slug: a.slug }];
    }
  }
  const index = [];
  for (const locale of ['en', 'zh-CN']) {
    const dir = join(directory, 'experience-data', locale);
    await mkdir(dir, { recursive: true });
    const items = [];
    for (const a of records.filter(a => a.language === locale)) {
      const { content, ...entry } = a;
      items.push(entry);
      await writeFile(join(dir, a.id + '.json'), JSON.stringify(a));
      // The existing document-center URL can also handle the legacy empty slug.
      // Only valid ordinary article URLs get additional HTML snapshots.
      const snapshot = shouldSnapshot(a.slug, 0);
      index.push({ id: a.id, language: a.language, slug: a.slug, updated_at: a.updated_at, display_date: a.display_date, snapshot });
      if (snapshot) await writeFile(join(directory, a.id + '.json'), JSON.stringify(a));
    }
    await writeFile(join(dir, 'index.json'), JSON.stringify({ items }));
  }
  await writeFile(join(directory, 'experience-index.json'), JSON.stringify(index));
  console.log('Exported ' + index.length + ' experience documents.');
}
