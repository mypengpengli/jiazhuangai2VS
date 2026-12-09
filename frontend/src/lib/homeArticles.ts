import type { Article } from '@/types/models';
import type { Locale } from './locale';

type ArticleListResponse = {
  items?: Article[];
  current_page?: number;
  total_pages?: number;
  total_items?: number;
};

const backendUrl = process.env.NEXT_PUBLIC_BACKEND_API_URL || 'http://localhost:8787';

async function fetchArticleList(locale: Locale, limit: number, sortBy: string, signal: AbortSignal) {
  const params = new URLSearchParams({
    limit: String(limit), page: '1', sortBy, orderDirection: 'desc', language: locale,
  });
  try {
    const response = await fetch(`${backendUrl}/api/articles?${params}`, { signal });
    if (!response.ok) return null;
    return await response.json() as ArticleListResponse;
  } catch {
    return null;
  }
}

export async function getLatestHomeArticles(locale: Locale, signal: AbortSignal) {
  const latest = await fetchArticleList(locale, 12, 'display_date', signal);
  return latest ? {
    items: latest.items ?? [],
    currentPage: latest.current_page ?? 1,
    totalPages: latest.total_pages ?? 1,
    totalItems: latest.total_items ?? 0,
  } : null;
}

export async function getPopularHomeArticles(locale: Locale, signal: AbortSignal) {
  const popular = await fetchArticleList(locale, 5, 'view_count', signal);
  return popular ? popular.items ?? [] : null;
}

export async function getHomeArticles(locale: Locale, signal: AbortSignal) {
  const [latest, popular] = await Promise.all([
    getLatestHomeArticles(locale, signal),
    getPopularHomeArticles(locale, signal),
  ]);
  return { latest, popular };
}

export type HomeArticles = Awaited<ReturnType<typeof getHomeArticles>>;
