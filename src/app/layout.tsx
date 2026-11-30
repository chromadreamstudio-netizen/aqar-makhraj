import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'عقار مخرج | المرجع الجريء للحقيقة والأمان العقاري في البصرة والعراق',
  description:
    'لا تنغش بسعر ولا بسند ولا بمقاول  خريطة إيجارات وعقارات البصرة بأسعار معلنة شبكة الثقة لفحص السند قبل العربون مؤشر الأسعار 3 عروض شركات والأقساط الآمنة.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ar" dir="rtl">
      <body className="bg-slate-50 text-slate-900 antialiased selection:bg-emerald-200 selection:text-emerald-950">
        {children}
      </body>
    </html>
  );
}