import { Suspense } from 'react';
import NewsStatus from '@/components/NewsStatus';

import ExperiencePage from '@/components/pages/ExperiencePage';

export default function Page() {
  return <Suspense fallback={<NewsStatus locale="zh-CN" />}><ExperiencePage locale="zh-CN" /></Suspense>;
}
