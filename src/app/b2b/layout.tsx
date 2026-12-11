import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'بوابة الشركاء للمقاولين ومكاتب العقار بالبصرة | عقار مَخْرَج',
  description: 'انضم لشبكة شركاء عقار مَخْرَج بالبصرة: شراكة تنفيذ بالعمولة بدون مقدم للمقاولين، وحجز المناطق لمكاتب العقار والمطورين.',
  alternates: { canonical: '/b2b' },
  openGraph: {
    title: 'بوابة الشركاء في البصرة (B2B) | عقار مَخْرَج',
    description: 'شراكة نجاح بدون مقدم للمقاولين ومقاعد حصرية لمكاتب العقار المعتمدة على خريطة البصرة.',
    url: '/b2b',
    images: ['/images/seller-iraq.jpg'],
  },
};

export default function B2BLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
