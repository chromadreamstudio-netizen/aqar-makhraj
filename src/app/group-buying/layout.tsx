import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'أفواج الشراء الجماعي بالبصرة — خصم 12% إلى 15% من المطورين',
  description:
    'انضم مجاناً لأفواج الشراء الجماعي في البصرة لانتزاع خصم جملة حقيقي بين 12% و15% من المطورين العقاريين مع فحص هندسي وقانوني كامل.',
  alternates: {
    canonical: '/group-buying',
  },
  openGraph: {
    title: 'أفواج الشراء الجماعي بالبصرة — اشترِ بسعر الجملة | عقار مخرج',
    description:
      'احسب كم توفر بـ 10 ثوانٍ واحجز مقعدك مجاناً بدون التزام في الفوج القادم.',
    url: '/group-buying',
    images: ['/images/vip-iraq.jpg'],
  },
};

export default function GroupBuyingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}