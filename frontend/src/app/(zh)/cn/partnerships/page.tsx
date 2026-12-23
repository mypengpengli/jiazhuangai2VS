import PartnershipsPage from '@/components/pages/PartnershipsPage';
import { localeAlternates } from '@/lib/locale';

export const metadata = {
  title: { absolute: '商务合作 | 加装AI助手' },
  description: '联系加装AI助手，洽谈 AI 产品体验、内容赞助和网站广告投放。',
  alternates: localeAlternates('/partnerships', 'zh-CN'),
};

export default function Page() {
  return <PartnershipsPage locale="zh-CN" />;
}
