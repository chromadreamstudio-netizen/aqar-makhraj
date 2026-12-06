import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'خريطة عقارات وإيجارات وأراضي البصرة بأسعار معلنة',
  description:
    'تصفح خريطة البصرة التفاعلية لشقق الإيجار والبيع والأراضي والبيوت بأسعار حقيقية ومعلنة بدون عبارة السعر عالخاص.',
  alternates: {
    canonical: '/explore',
  },
  openGraph: {
    title: 'خريطة كل شبر بالبصرة بأسعار معلنة | عقار مخرج',
    description:
      'إيجار، بيع، وأراضٍ في البصرة بأسعار شفافة ومباشرة على الخريطة التفاعلية.',
    url: '/explore',
    images: ['/images/hero-iraq.jpg'],
  },
};

export default function ExploreLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}