import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'الفحص الهندسي المستقل واستلام العقارات قبل الشراء في البصرة والعراق',
  description:
    'افحص بيتك أو شقتك قبل العربون بكاميرا حرارية ومقياس رطوبة وليزر لكشف التسريبات وعيوب الكهرباء والعزل، مع تقرير هندسي مصور في البصرة وبغداد وأربيل.',
  alternates: {
    canonical: '/services/snagging',
  },
  openGraph: {
    title: 'الفحص الهندسي قبل الشراء (Property Snagging) | عقار مخرج',
    description:
      'اكشف العيوب المخفية قبل دفع العربون بتقرير هندسي مصور يحميك من الخسائر.',
    url: '/services/snagging',
    images: ['/images/buyer-iraq.jpg'],
  },
};

export default function SnaggingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}