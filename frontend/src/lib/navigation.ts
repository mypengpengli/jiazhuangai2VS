import {
  Bot,
  Cpu,
  Home,
  Image as ImageIcon,
  Lightbulb,
  MessageSquareText,
  Music2,
  NotebookTabs,
  Wrench,
} from 'lucide-react';

const languageModels = ['test', 'da-yu-yan-mo-xing'];

// Both legacy article breadcrumbs and bookmarked single-category links
// point to the same public feed. Keep admin/API category filters exact.
export function publicArticleFilter(params: Pick<URLSearchParams, 'get'>) {
  const categories = params.get('categories') || undefined;
  const category = categories ? undefined : params.get('category') || undefined;
  if (languageModels.includes(categories || category || '')) {
    return { category: undefined, categories: languageModels.join(',') };
  }
  return { category, categories };
}

export const primaryNavigation = [
  { label: '首页', en: 'Home', href: '/', icon: Home },
  { label: '大语言模型', en: 'LLMs', href: `/articles?categories=${languageModels.join(',')}`, icon: MessageSquareText },
  { label: '生图模型', en: 'Images', href: '/articles?categories=s,thyroid-basics', icon: ImageIcon },
  { label: '视频模型', en: 'Video', href: '/articles?category=video', icon: Bot },
  { label: '音频模型', en: 'Audio', href: '/articles?categories=voice,music', icon: Music2 },
  { label: 'AI硬件', en: 'Hardware', href: '/articles?category=hardware', icon: Cpu },
  { label: 'AI工具', en: 'Tools', href: '/articles?categories=soft,locksoft', icon: Wrench },
  { label: '本站经验分享', en: 'Field Notes', href: '/experience', icon: NotebookTabs },
];

export const contactEmail = '306100898@qq.com';

export const footerNavigation = [
  { label: 'AI 新鲜事', en: 'AI News', href: '/', icon: Lightbulb },
  ...primaryNavigation.slice(1),
];
