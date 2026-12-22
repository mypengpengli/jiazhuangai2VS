import { Edition, editionMetadata, editionParams } from '@/lib/newsSnapshot';

export const dynamicParams = false;
export const generateStaticParams = () => editionParams('zh-CN');
export const generateMetadata = editionMetadata;
export default Edition;
