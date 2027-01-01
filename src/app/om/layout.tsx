import { Suspense } from 'react';
import type { Metadata } from 'next';
import MuscatNavbar from '@/components/om/MuscatNavbar';

export const metadata: Metadata = {
  title: {
    default: 'عقار مخرج عمان | محول الكروكي الذكي وخرائط مكاتب مسقط',
    template: '%s | عقار مخرج عمان',
  },
  description:
    'حول صورة الكروكي (UTM Zone 40N) إلى موقع دقيق على خريطة مسقط بالقمر الصناعي خلال ثوان واحصل على رابط خريطة خاص بمكتبك العقاري لبايو إنستغرام بدون منافسين.',
};

export default function MuscatLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900" dir="rtl">
      <Suspense fallback={<div className="h-16 bg-slate-950 border-b border-slate-800" />}>
        <MuscatNavbar />
      </Suspense>
      {children}
    </div>
  );
}
