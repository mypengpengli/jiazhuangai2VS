import { Suspense } from 'react';
import NewsStatus from '@/components/NewsStatus';

import ArticlesPage from '@/components/pages/ArticlesPage';

export default function Page() {
  return <Suspense fallback={<NewsStatus locale="zh-CN" />}><ArticlesPage locale="zh-CN" /></Suspense>;
}
