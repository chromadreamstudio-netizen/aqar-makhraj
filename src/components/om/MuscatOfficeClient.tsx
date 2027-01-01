'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import MuscatLeafletMap, { type MapPlotItem } from '@/components/om/MuscatLeafletMap';
import { estimateOmanVillaBuild } from '@/lib/muscatGeo';
import type { OmListing, OmOffice } from '@/lib/muscatSupabase';

interface Props {
  office: OmOffice;
  listings: OmListing[];
}

export default function MuscatOfficeClient({ office, listings }: Props) {
  const [districtFilter, setDistrictFilter] = useState<string>('الكل');
  const [selectedId, setSelectedId] = useState<string | null>(listings[0]?.id ?? null);

  const districts = useMemo(() => {
    const uniq = Array.from(new Set(listings.map((l) => l.district).filter(Boolean)));
    return ['الكل', ...uniq];
  }, [listings]);

  const filtered = useMemo(() => {
    if (districtFilter === 'الكل') return listings;
    return listings.filter((l) => l.district === districtFilter);
  }, [listings, districtFilter]);

  const selected = useMemo(
    () => filtered.find((l) => l.id === selectedId) || filtered[0] || null,
    [filtered, selectedId]
  );

  const mapPlots: MapPlotItem[] = useMemo(
    () =>
      filtered.map((item) => ({
        id: item.id,
        title: item.title,
        district: item.district,
        price_omr: item.price_omr,
        area_sqm: item.area_sqm,
        plot_number: item.plot_number,
        lat: item.lat,
        lng: item.lng,
        polygon: item.polygon_json,
      })),
    [filtered]
  );

  const officeWaDigits = (office.whatsapp || office.phone || '905363191820').replace(/\D/g, '');
  const buildEst = selected ? estimateOmanVillaBuild(selected.area_sqm) : null;

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* شريط المعاينة التجريبية للمكاتب قبل الاشتراك */}
      {office.plan === 'demo' && (
        <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs sm:text-sm font-bold text-amber-950">
             <strong>معاينة جاهزة لمكتبكم:</strong> هكذا سيظهر رابط بايو إنستغرام الخاص بمكتبكم لعملائكم في مسقط بدون أي منافسين.
          </div>
          <Link
            href="/om#pricing"
            className="shrink-0 text-center bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs px-4 py-2.5 rounded-xl transition"
          >
            تفعيل الحساب الرسمي (19 ر.ع/شهر)
          </Link>
        </div>
      )}

      {/* ترويسة المكتب */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-black text-slate-900">{office.name}</h1>
            <span className="text-[11px] font-black bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-full">
               خريطة عروض محدثة
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 font-bold mt-1">
             {office.district || 'مسقط سلطنة عمان'}  {listings.length} عقار متاح على القمر الصناعي
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <a
            href={`https://wa.me/${officeWaDigits}?text=${encodeURIComponent(
              `السلام عليكم ${office.name} تصفحت خريطة عروضكم وأرغب بالاستفسار.`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs sm:text-sm px-5 py-3 rounded-xl shadow-sm transition"
          >
             تواصل مباشر مع المكتب (واتساب)
          </a>
        </div>
      </div>

      {/* فلاتر المناطق */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {districts.map((dist) => (
          <button
            key={dist}
            type="button"
            onClick={() => setDistrictFilter(dist)}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold whitespace-nowrap transition ${
              districtFilter === dist
                ? 'bg-slate-900 text-white shadow'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            {dist}
          </button>
        ))}
      </div>

      {/* الخريطة + القائمة */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-4">
          <MuscatLeafletMap
            plots={mapPlots}
            selectedId={selected?.id ?? null}
            onSelectPlot={(id) => setSelectedId(id)}
            heightClass="h-[420px] sm:h-[520px]"
          />

          {selected && buildEst && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-black text-slate-900 text-base sm:text-lg">{selected.title}</h2>
                  <div className="text-xs text-slate-500 font-bold mt-0.5">
                    {selected.district}
                    {selected.phase_block ? `  ${selected.phase_block}` : ''}
                    {selected.plot_number ? `  قطعة #${selected.plot_number}` : ''}
                  </div>
                </div>
                {selected.price_omr && (
                  <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 font-black text-sm sm:text-base px-3.5 py-1.5 rounded-xl shrink-0">
                    {Number(selected.price_omr).toLocaleString('en-US')} ر.ع
                  </div>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-200">
                  <div className="text-slate-400 font-bold">المساحة</div>
                  <div className="font-black text-slate-900 mt-0.5">
                    {selected.area_sqm ? `${selected.area_sqm} م` : ''}
                  </div>
                </div>
                <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-200">
                  <div className="text-slate-400 font-bold">الاستعمال</div>
                  <div className="font-black text-slate-900 mt-0.5">{selected.land_use || 'سكني'}</div>
                </div>
                <div className="bg-amber-50 rounded-xl p-2.5 border border-amber-200">
                  <div className="text-amber-700 font-bold">تقدير بناء فيلا</div>
                  <div className="font-black text-amber-950 mt-0.5">
                    ~{buildEst.turnkeyOmr.toLocaleString('en-US')} ر.ع
                  </div>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-2 pt-1">
                <a
                  href={`https://www.google.com/maps?q=${selected.lat},${selected.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-center bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs py-3 rounded-xl transition"
                >
                   الوصول للموقع عبر Google Maps
                </a>
                <a
                  href={`https://wa.me/${officeWaDigits}?text=${encodeURIComponent(
                    `السلام عليكم مهتم بهذا العرض على خريطتكم:\n${selected.title}\nالمنطقة: ${selected.district}\nرقم القطعة: ${selected.plot_number || '-'}\nالسعر المعلن: ${selected.price_omr || '-'} ر.ع`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-center bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs py-3 rounded-xl transition"
                >
                   استفسر عن هذه القطعة الآن
                </a>
              </div>
            </div>
          )}
        </div>

        {/* بطاقات العروض */}
        <div className="lg:col-span-5 space-y-3 max-h-[680px] overflow-y-auto pr-1">
          {filtered.map((item) => {
            const active = selected?.id === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedId(item.id)}
                className={`w-full text-right rounded-2xl border p-4 transition ${
                  active
                    ? 'bg-emerald-50/70 border-emerald-500 ring-2 ring-emerald-200 shadow-sm'
                    : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="font-black text-slate-900 text-sm">{item.title}</div>
                  {item.price_omr && (
                    <span className="text-xs font-black text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-lg shrink-0">
                      {Number(item.price_omr).toLocaleString('en-US')} ر.ع
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3 text-[11px] font-bold text-slate-500 mt-2">
                  <span> {item.district}</span>
                  {item.area_sqm && <span> {item.area_sqm} م</span>}
                  {item.plot_number && <span># قطعة {item.plot_number}</span>}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </main>
  );
}
