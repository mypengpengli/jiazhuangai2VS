export const dynamic = 'force-static';

import type { Metadata } from 'next';
import HomePage from '@/components/pages/HomePage';
import { getHomeArticles } from '@/lib/homeArticles';

export const metadata: Metadata = {
  alternates: { canonical: '/', languages: { 'zh-CN': '/', en: '/en', 'x-default': '/' } },
};

export default async function Page() {
  const articles = await getHomeArticles('zh-CN', AbortSignal.timeout(10_000));
  return <HomePage locale="zh-CN" initialArticles={articles} />;
}
