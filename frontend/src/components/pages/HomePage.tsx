'use client';

import Link from 'next/link';
import { ArrowRight, Flame, FolderKanban, Newspaper, RefreshCw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import ArticleFeed from '@/components/ArticleFeed';
import SearchBox from '@/components/SearchBox';
import { getLatestHomeArticles, getPopularHomeArticles, type HomeArticles } from '@/lib/homeArticles';
import { primaryNavigation } from '@/lib/navigation';
import { articlePath, localizedPath, type Locale } from '@/lib/locale';

const REFRESH_INTERVAL_MS = 60_000;
const REQUEST_TIMEOUT_MS = 10_000;

export default function HomePage({ locale, initialArticles }: { locale: Locale; initialArticles: HomeArticles }) {
  const en = locale === 'en';
  const [{ latest, version }, setLatest] = useState({ latest: initialArticles.latest, version: 0 });
  const [popular, setPopular] = useState(initialArticles.popular);
  const [refreshing, setRefreshing] = useState(true);
  const [refreshFailed, setRefreshFailed] = useState(false);
  const refreshNow = useRef<(() => void) | null>(null);

  useEffect(() => {
    const page = new AbortController();
    let lastRefresh = 0;
    let pending = false;

    async function load<T>(fetchNews: (locale: Locale, signal: AbortSignal) => Promise<T>) {
      const request = new AbortController();
      const cancel = () => request.abort();
      const timeout = window.setTimeout(cancel, REQUEST_TIMEOUT_MS);
      page.signal.addEventListener('abort', cancel, { once: true });
      try {
        return await fetchNews(locale, request.signal);
      } finally {
        window.clearTimeout(timeout);
        page.signal.removeEventListener('abort', cancel);
      }
    }

    async function refreshLatest(force = false) {
      if (pending || document.hidden || (!force && Date.now() - lastRefresh < REFRESH_INTERVAL_MS)) return;
      pending = true;
      setRefreshing(true);
      let next = await load(getLatestHomeArticles);
      if (!next && !page.signal.aborted) next = await load(getLatestHomeArticles);
      if (page.signal.aborted) return;
      pending = false;
      lastRefresh = next ? Date.now() : 0;
      setRefreshing(false);
      setRefreshFailed(!next);
      if (!next) return;
      const articles = next;
      setLatest((current) => {
        const previous = current.latest;
        const unchanged = previous?.totalItems === articles.totalItems &&
          previous.totalPages === articles.totalPages &&
          previous.items.length === articles.items.length &&
          previous.items.every((article, index) => article.id === articles.items[index].id && article.updated_at === articles.items[index].updated_at);
        return unchanged ? current : { latest: articles, version: current.version + 1 };
      });
    }

    const refreshOnReturn = () => { void refreshLatest(); };
    const refreshOnDemand = () => { void refreshLatest(true); };
    refreshNow.current = refreshOnDemand;
    void refreshLatest();
    void load(getPopularHomeArticles).then((articles) => {
      if (!page.signal.aborted && articles) setPopular(articles);
    });
    window.addEventListener('focus', refreshOnReturn);
    window.addEventListener('pageshow', refreshOnReturn);
    window.addEventListener('online', refreshOnDemand);
    document.addEventListener('visibilitychange', refreshOnReturn);
    return () => {
      page.abort();
      refreshNow.current = null;
      window.removeEventListener('focus', refreshOnReturn);
      window.removeEventListener('pageshow', refreshOnReturn);
      window.removeEventListener('online', refreshOnDemand);
      document.removeEventListener('visibilitychange', refreshOnReturn);
    };
  }, [locale]);

  return (
    <div className="page-shell py-5 sm:py-7">
      <section className="glass-surface grid gap-4 p-4 sm:p-5 md:grid-cols-[minmax(0,1fr)_minmax(360px,0.9fr)] md:items-center">
        <div>
          <p className="text-sm font-semibold text-brand">{en ? 'AI News' : 'AI 新鲜事'}</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-950 sm:text-3xl">{en ? 'What’s new in AI' : '把 AI 进展讲清楚'}</h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">{en ? 'Follow new models, tools, and practical applications.' : '关注模型、工具与应用变化，快速找到值得继续阅读的内容。'}</p>
        </div>
        <SearchBox compact locale={locale} />
      </section>

      <div className="mt-7 grid gap-7 lg:grid-cols-[minmax(0,1fr)_300px]">
        <section aria-labelledby="latest-heading">
          <div className="mb-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2"><Newspaper className="size-5 text-brand" /><h2 id="latest-heading" className="text-xl font-bold text-slate-900">{en ? 'Latest News' : '最新资讯'}</h2></div>
            <div className="flex items-center gap-2">
              {latest && <span className="text-sm text-slate-400">{en ? `${latest.totalItems} articles` : `共 ${latest.totalItems} 篇`}</span>}
              <button type="button" onClick={() => refreshNow.current?.()} disabled={refreshing} className="inline-flex min-h-10 items-center gap-1 rounded-control px-2 text-sm font-medium text-brand hover:bg-sky-50 disabled:opacity-60">
                <RefreshCw aria-hidden="true" className={refreshing ? 'size-4 animate-spin' : 'size-4'} />
                {en ? 'Refresh' : '刷新'}
              </button>
            </div>
          </div>
          {latest && refreshFailed && (
            <p role="status" className="mb-4 text-sm text-slate-500">
              {en ? 'Update unavailable. Showing previously loaded news.' : '资讯暂时无法更新，正在显示上次加载的内容。'}
            </p>
          )}
          {latest ? (
            <ArticleFeed key={version} locale={locale} initialArticles={latest.items} initialPage={latest.currentPage} totalPages={latest.totalPages} totalItems={latest.totalItems} refreshing={refreshing} />
          ) : (
            <p role="status" className="py-12 text-center text-sm text-slate-500">
              {refreshing ? (en ? 'Loading news…' : '正在加载资讯…') : (en ? 'News is temporarily unavailable. Please try again.' : '资讯暂时无法加载，请稍后再试。')}
            </p>
          )}
        </section>

        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <section className="surface-card p-4" aria-labelledby="hot-heading">
            <div className="mb-3 flex items-center gap-2"><Flame className="size-4 text-hot" /><h2 id="hot-heading" className="text-sm font-semibold text-slate-900">{en ? 'Popular Articles' : '热门文章'}</h2></div>
            <ol className="grid gap-1">
              {popular?.map((article, index) => (
                <li key={article.id}>
                  <Link href={articlePath(article)} prefetch={false} className="flex min-h-11 items-start gap-3 rounded-control px-1 py-1.5 transition hover:bg-slate-50">
                    <span className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${index < 3 ? 'bg-orange-100 text-hot' : 'bg-slate-100 text-slate-500'}`}>{index + 1}</span>
                    <span className="line-clamp-2 text-sm leading-5 text-slate-700">{article.title}</span>
                  </Link>
                </li>
              ))}
            </ol>
          </section>

          <section className="surface-card p-4" aria-labelledby="category-heading">
            <div className="mb-3 flex items-center gap-2"><FolderKanban className="size-4 text-brand" /><h2 id="category-heading" className="text-sm font-semibold text-slate-900">{en ? 'Browse Categories' : '分类浏览'}</h2></div>
            <nav className="grid grid-cols-2 gap-1.5">
              {primaryNavigation.slice(1, -1).map(({ href, icon: Icon, label, en: english }) => <Link key={href} href={localizedPath(href, locale)} className="flex min-h-11 items-center gap-1.5 rounded-control px-2 text-xs font-medium text-slate-600 transition hover:bg-sky-50 hover:text-brand-strong"><Icon className="size-3.5 shrink-0" />{en ? english : label}</Link>)}
            </nav>
          </section>

          <section className="surface-card p-4">
            <p className="text-sm font-semibold text-slate-900">{en ? 'Field Notes' : '本站经验分享'}</p>
            <p className="mt-2 text-sm leading-6 text-slate-500">{en ? 'Notes on tools, workflows, and running the site.' : '记录工具实践、内容工作流和网站维护过程。'}</p>
            <Link href={localizedPath('/experience', locale)} className="mt-3 inline-flex min-h-10 items-center gap-1 text-sm font-medium text-brand transition hover:text-brand-strong">{en ? 'Open Field Notes' : '进入文档中心'}<ArrowRight className="size-4" /></Link>
          </section>
        </aside>
      </div>
    </div>
  );
}
