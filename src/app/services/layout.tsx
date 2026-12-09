import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'شركات الإنهاءات والترميم والطاقة الشمسية في البصرة (عروض تنافسية مجاناً)',
  description:
    'قارن 3 عروض أسعار مجاناً من شركات وخلفات موثقين في البصرة للترميم والإنهاءات، الطاقة الشمسية، السبالت، العزل الحراري، والمطابخ بـ 0% عمولة على صاحب البيت.',
  alternates: {
    canonical: '/services',
  },
  openGraph: {
    title: '3 عروض ترميم وطاقة شمسية مجاناً في البصرة | عقار مخرج',
    description:
      'لا تقبل أول سعر من المقاول؛ احصل على 3 عروض من شركات وخلفات موثقين بالبصرة مجاناً.',
    url: '/services',
    images: ['/images/seller-iraq.jpg'],
  },
};

export default function ServicesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}