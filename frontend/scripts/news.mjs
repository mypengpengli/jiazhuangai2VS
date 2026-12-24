import { maxSnapshots, shouldSnapshot } from './routes.mjs';
import { exportExperience } from './experience.mjs';
import { mkdir, writeFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';

const api = 'https://api.jiazhuangai.com/api/articles';
const directory = '.news';
const limit = 60;

async function page(n, experience = false) {
  const url = new URL(api);
  url.search = new URLSearchParams({
    page: String(n), limit: String(limit), language: 'all',
    includeContent: String(experience || (n - 1) * limit < maxSnapshots), sortBy: 'display_date', orderDirection: 'desc',
  });
  if (experience) url.searchParams.set('category', 'site-experience');
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(25000) });
      if (!response.ok) throw new Error('Article feed HTTP ' + response.status);
      const data = await response.json();
      if (!Array.isArray(data.items) || data.current_page !== n || !Number.isSafeInteger(data.total_items) || data.total_items < 0 || (!experience && !data.total_items)) {
        throw new Error('Incomplete feed on page ' + n);
      }
      return data;
    } catch (error) {
      if (attempt >= 3) throw error;
      await delay(1000 * attempt);
    }
  }
}

// Read both languages together so neither the build nor the sitemap needs a
// separate API call per article. Reject partial exports instead of publishing gaps.
async function snapshot() {
  const first = await page(1);
  const articles = [...first.items];
  for (let i = 2; i <= first.total_pages; i += 3) {
    const pages = await Promise.all(Array.from({ length: Math.min(3, first.total_pages - i + 1) }, (_, j) => page(i + j)));
    for (const part of pages) articles.push(...part.items);
  }
  const records = new Map(articles.map(item => [item.id, item]));
  if (records.size !== first.total_items || articles.length !== records.size) {
    throw new Error('Feed changed during export. Retry the build.');
  }
  for (const article of articles) {
    const source = records.get(article.translation_of);
    if (source) {
      article.translations = [{ language: source.language, slug: source.slug }];
      source.translations = [{ language: article.language, slug: article.slug }];
    }
  }
  await mkdir(directory, { recursive: true });
  const index = [];
  for (const article of articles) {
    if (!Number.isSafeInteger(article.id) || !article.slug || !['en','zh-CN'].includes(article.language)) {
      throw new Error('Invalid news record: ' + article.id);
    }
    const { id, language, slug, updated_at, display_date } = article;
    const snapshot = shouldSnapshot(slug, index.length);
    index.push({ id, language, slug, updated_at, display_date, snapshot });
    if (!snapshot) continue;
    await writeFile(directory + '/' + id + '.json', JSON.stringify(article));
  }
  await writeFile(directory + '/index.json', JSON.stringify(index));
  console.log('Exported ' + index.length + ' news articles.');
}

try {
  await snapshot();
} catch (error) {
  if (error.message !== 'Feed changed during export. Retry the build.') throw error;
  console.warn('News changed during the export, restarting once.');
  await snapshot();
}

await exportExperience(n => page(n, true), directory);
