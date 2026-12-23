import PartnershipsPage from '@/components/pages/PartnershipsPage';
import { localeAlternates } from '@/lib/locale';

export const metadata = {
  title: { absolute: 'Partnerships | Jiazhuang AI' },
  description: 'Contact Jiazhuang AI about product testing, sponsored content and advertising.',
  alternates: localeAlternates('/partnerships', 'en'),
};

export default function Page() {
  return <PartnershipsPage locale="en" />;
}
