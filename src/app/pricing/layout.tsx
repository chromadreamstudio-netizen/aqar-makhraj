import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'الباقات والأسعار — مجاني للمواطن وباقات PRO وVIP للمحترفين',
  description:
    'كل الأدوات الأساسية مجانية للأفراد في البصرة، مع باقات PRO للمكاتب والشركات وعضوية VIP Elite للمستثمرين والدفع السهل عبر سوبر كي.',
  alternates: {
    canonical: '/pricing',
  },
  openGraph: {
    title: 'باقات وأسعار عقار مخرج — دفع سهل عبر سوبر كي',
    description:
      'مجاني للمواطن ومضاعف أرباح للمكاتب وشركات الترميم وتسليم مفتاح والطاقة ومستثمري الكاش.',
    url: '/pricing',
    images: ['/images/hero-iraq.jpg'],
  },
};

export default function PricingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}