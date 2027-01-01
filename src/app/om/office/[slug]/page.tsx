import { Suspense } from 'react';
import Link from 'next/link';
import { getMuscatSupabase, type OmListing, type OmOffice } from '@/lib/muscatSupabase';
import MuscatOfficeClient from '@/components/om/MuscatOfficeClient';

async function MuscatOfficeLoader({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const sb = getMuscatSupabase();

  if (!sb) {
    return (
      <div className="max-w-xl mx-auto py-20 px-4 text-center">
        <h1 className="text-xl font-black text-slate-900">إعدادات قاعدة البيانات غير مكتملة</h1>
      </div>
    );
  }

  const { data: office } = await sb
    .from('om_offices')
    .select('*')
    .eq('slug', slug)
    .eq('is_active', true)
    .maybeSingle();

  if (!office) {
    return (
      <div className="max-w-xl mx-auto py-20 px-4 text-center space-y-4">
        <h1 className="text-2xl font-black text-slate-900">صفحة المكتب غير موجودة</h1>
        <p className="text-sm text-slate-500">
          تحقق من صحة الرابط أو جرب أداة تحويل الكروكي الذكي لسلطنة عمان.
        </p>
        <Link
          href="/om"
          className="inline-block bg-emerald-600 text-white font-black text-sm px-6 py-3 rounded-xl"
        >
          العودة لبوابة مسقط
        </Link>
      </div>
    );
  }

  const { data: listings } = await sb
    .from('om_listings')
    .select('*')
    .eq('office_slug', slug)
    .eq('status', 'active')
    .order('created_at', { ascending: false });

  return (
    <MuscatOfficeClient
      office={office as OmOffice}
      listings={(listings as OmListing[]) || []}
    />
  );
}

export default function MuscatOfficePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 py-16 text-center text-slate-500 font-bold">
          جاري تحميل خريطة المكتب...
        </div>
      }
    >
      <MuscatOfficeLoader params={params} />
    </Suspense>
  );
}
