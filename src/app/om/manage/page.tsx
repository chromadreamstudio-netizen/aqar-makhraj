import { Suspense } from 'react';
import type { Metadata } from 'next';
import MuscatManageClient from '@/components/om/MuscatManageClient';

export const metadata: Metadata = {
  title: 'لوحة إدارة المكتب',
  description: 'إضافة الكروكيات وإدارة عروض خريطة مكتبك في مسقط.',
};

export default function MuscatManagePage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-4xl mx-auto py-16 text-center text-slate-500 font-bold">
          جاري تحميل لوحة إدارة المكتب...
        </div>
      }
    >
      <MuscatManageClient />
    </Suspense>
  );
}
