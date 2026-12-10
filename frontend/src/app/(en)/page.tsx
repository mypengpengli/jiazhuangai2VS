export const dynamic = 'force-static';

import { localeAlternates } from '@/lib/locale';
import type { Metadata } from 'next';
import HomePage from '@/components/pages/HomePage';
import { getHomeArticles } from '@/lib/homeArticles';

export const metadata: Metadata = {
  title: { absolute: 'Jiazhuang AI | AI News and Tools' },
  description: 'News on AI models, useful tools, and practical workflows.',
  alternates: localeAlternates('/', 'en'),
  openGraph: { title: 'Jiazhuang AI | AI News and Tools', locale: 'en_US', url: '/' },
  twitter: { card: 'summary', title: 'Jiazhuang AI | AI News and Tools', description: 'News on AI models, useful tools, and practical workflows.' },
};

export default async function Page() {
  const articles = await getHomeArticles('en', AbortSignal.timeout(10_000));
  return <HomePage locale="en" initialArticles={articles} />;
}
