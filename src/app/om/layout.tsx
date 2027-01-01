import { Suspense } from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import MuscatNavbar from '@/components/om/MuscatNavbar';

export const metadata: Metadata = {
  title: {
    default: 'عقار مخرج عُمان | محوّل الكروكي الذكي وخرائط مكاتب مسقط',
    template: '%s | عقار مخرج عُمان',
  },
  description:
    'أداة برمجية سحابية (SaaS) لتحويل إحداثيات الكروكي (UTM Zone 40N) إلى خرائط قمر صناعي وصفحات خرائط رقمية مستقلة للمكاتب في مسقط وسلطنة عُمان.',
};

export default function MuscatLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900" dir="rtl">
      <Suspense fallback={<div className="h-16 bg-slate-950 border-b border-slate-800" />}>
        <MuscatNavbar />
      </Suspense>
      <div className="flex-1">{children}</div>
      <footer className="bg-slate-950 text-slate-400 border-t border-slate-800 py-8 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-center sm:text-right space-y-1">
            <div className="font-black text-white">
              عقار مخرج عُمان — Aqar Makhraj Oman (Mapping &amp; Krooki SaaS)
            </div>
            <div>
              أداة برمجية سحابية لتحويل الإحداثيات والخرائط الرقمية • الدعم الرسمي:{' '}
              <a href="mailto:info@aqarmakhraj.com" className="text-emerald-400 hover:underline">
                info@aqarmakhraj.com
              </a>
            </div>
          </div>
          <div className="flex items-center gap-4 font-bold">
            <Link href="/om/legal" className="hover:text-white transition">
              الشروط والأحكام
            </Link>
            <Link href="/om/legal" className="hover:text-white transition">
              سياسة الاسترداد (7 أيام)
            </Link>
            <Link href="/om/legal" className="hover:text-white transition">
              الخصوصية
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
