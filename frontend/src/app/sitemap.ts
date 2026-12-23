import type { MetadataRoute } from 'next';
import { articlePath, localizedPath, type Locale } from '@/lib/locale';

type SitemapArticle = { slug: string; language?: Locale; updated_at?: string; display_date?: string | null };

const siteUrl = 'https://jiazhuangai.com';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [];
  for (const [path, changeFrequency, priority] of [
    ['/', 'hourly', 1], ['/about', 'monthly', 0.5], ['/partnerships', 'monthly', 0.5], ['/experience', 'weekly', 0.7],
  ] as const) {
    const en = siteUrl + localizedPath(path, 'en');
    const zh = siteUrl + localizedPath(path, 'zh-CN');
    for (const url of [en, zh]) {
      staticRoutes.push({ url, changeFrequency, priority, alternates: { languages: { en, 'zh-CN': zh, 'x-default': en } } });
    }
  }
  staticRoutes.push({ url: `${siteUrl}/cn/tools`, changeFrequency: 'weekly', priority: 0.5 });
  if (process.env.NEWS_SNAPSHOT) {
    const { readFile } = await import('node:fs/promises');
    const articles: SitemapArticle[] = JSON.parse(await readFile('.news/index.json', 'utf8'));
    return [...staticRoutes, ...articles.map(article => ({
      url: siteUrl + articlePath(article),
      lastModified: article.updated_at || article.display_date || new Date(),
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    }))];
  }
  const backendUrl = process.env.NEXT_PUBLIC_BACKEND_API_URL || 'http://localhost:8787';
  try {
    const first = await fetch(`${backendUrl}/api/articles?limit=100&page=1&sortBy=updated_at&orderDirection=desc&language=all`, { next: { revalidate: 3600 } });
    if (!first.ok) return staticRoutes;
    const initial = await first.json() as { items?: SitemapArticle[]; total_pages?: number };
    const remainingPages = Math.max(0, Math.min(initial.total_pages || 1, 50) - 1);
    const pages = await Promise.all(Array.from({ length: remainingPages }, (_, index) => fetch(`${backendUrl}/api/articles?limit=100&page=${index + 2}&sortBy=updated_at&orderDirection=desc&language=all`, { next: { revalidate: 3600 } }).then((response) => response.ok ? response.json() : { items: [] })));
    const articles = [...(initial.items || []), ...pages.flatMap((page: { items?: SitemapArticle[] }) => page.items || [])];
    return [...staticRoutes, ...articles.map((article) => ({ url: `${siteUrl}${articlePath(article)}`, lastModified: article.updated_at || article.display_date || new Date(), changeFrequency: 'weekly' as const, priority: 0.8 }))];
  } catch {
    return staticRoutes;
  }
}
