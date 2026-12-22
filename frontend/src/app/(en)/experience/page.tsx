import { Suspense } from 'react';
import NewsStatus from '@/components/NewsStatus';

import ExperiencePage from '@/components/pages/ExperiencePage';

export const metadata = { title: { absolute: 'Field Notes | Jiazhuang AI' } };

export default function Page() {
  return <Suspense fallback={<NewsStatus locale="en" />}><ExperiencePage locale="en" /></Suspense>;
}
