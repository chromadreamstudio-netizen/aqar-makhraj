import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'حاسبة تكلفة البناء والترميم بالبصرة - عرض سعر رسمي ومعتمد',
  description: 'احسب تكلفة البناء أو الترميم أو الطاقة الشمسية والسبالت في البصرة خلال ثوانٍ، واطلب كشفاً ميدانياً وعرض سعر رسمي ومكتوب بإشراف إدارة عقار مَخْرَج.',
  alternates: { canonical: '/services' },
  openGraph: {
    title: 'حاسبة تكلفة البناء والترميم بالبصرة | عقار مخرج',
    description: 'اعرف المقايسة العادلة لشغلك بالبصرة خلال ثوانٍ واطلب كشفاً ميدانياً وعرض سعر رسمي ومكتوب من إدارة عقار مَخْرَج.',
    url: '/services',
    images: ['/images/seller-iraq.jpg'],
  },
};

export default function ServicesLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
