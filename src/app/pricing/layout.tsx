import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'آلية العمل والشراكة | عقار مَخْرَج — البصرة',
  description:
    'تعرف على آلية العمل والشراكة في منصة عقار مَخْرَج بالبصرة: مجاني للمواطن وصاحب البيت، شراكة نجاح بدون مقدم للمقاولين، وحجز المناطق لمكاتب العقار المعتمدة.',
  alternates: {
    canonical: '/pricing',
  },
  openGraph: {
    title: 'آلية العمل والشراكة في البصرة | عقار مَخْرَج',
    description:
      'مجاني لصاحب البيت، شراكة نجاح للمقاولين بدون اشتراك شهري، ومقاعد حصرية لمكاتب العقار المعتمدة في البصرة.',
    url: '/pricing',
    images: ['/images/seller-iraq.jpg'],
  },
};

export default function PricingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}