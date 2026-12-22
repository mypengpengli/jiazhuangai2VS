import { Suspense } from 'react';
import NewsStatus from '@/components/NewsStatus';

import ArticlesPage from '@/components/pages/ArticlesPage';

export const metadata = { title: { absolute: 'AI News | Jiazhuang AI' } };

export default function Page() {
  return <Suspense fallback={<NewsStatus locale="en" />}><ArticlesPage locale="en" /></Suspense>;
}
