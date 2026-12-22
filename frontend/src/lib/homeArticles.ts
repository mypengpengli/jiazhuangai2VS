import { publicNews } from './publicNews';
import type { Article } from '@/types/models';
import type { Locale } from './locale';

type ArticleListResponse = {
  items?: Article[];
  current_page?: number;
  total_pages?: number;
  total_items?: number;
};

async function fetchArticleList(locale: Locale, limit: number, sortBy: string, signal: AbortSignal, refresh = false) {
  const params = new URLSearchParams({
    limit: String(limit), page: '1', sortBy, orderDirection: 'desc', language: locale,
  });
  try {
    return await publicNews<ArticleListResponse>('?' + params, signal, refresh);
  } catch {
    return null;
  }
}

export async function getLatestHomeArticles(locale: Locale, signal: AbortSignal, refresh = false) {
  const latest = await fetchArticleList(locale, 12, 'display_date', signal, refresh);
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
