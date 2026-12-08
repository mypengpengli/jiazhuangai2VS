'use client';

import { lazy, Suspense, useEffect, useState } from 'react';
import { htmlBodyText } from '@/lib/articleText';

const RichArticleBody = lazy(() => import('./RichArticleBody'));

export default function ArticleBody({ content, contentType, title }: {
  content: string;
  contentType: string;
  title: string;
}) {
  const [hydrated, setHydrated] = useState(false);

  // Render readable text on Pages and load the rich text parser after hydration.
  useEffect(() => setHydrated(true), []);

  const fallback = <div className="content-prose mt-7 whitespace-pre-wrap">{contentType === 'html' ? htmlBodyText(content) : content}</div>;

  return (
    <Suspense fallback={fallback}>
      {hydrated ? <RichArticleBody content={content} contentType={contentType} title={title} /> : fallback}
    </Suspense>
  );
}
