'use client';

import { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import Navbar from '../../components/Navbar';
import { supabase } from '../../lib/supabase';
import { ADMIN_WHATSAPP } from '../../lib/basraData';
import type { MarketListing } from '../../components/BasraLeafletMap';

function formatListingPrice(item: Pick<MarketListing, 'price' | 'currency' | 'price_period'>) {
  if (item.currency === 'USD') {
    const suffix = item.price_period === 'monthly' ? ' / شهر' : '';
    return `$${Number(item.price).toLocaleString()}${suffix}`;
  }
  const num = Number(item.price);
  const label = num < 10000 ? `${num.toLocaleString()} مليون د.ع` : `${num.toLocaleString()} د.ع`;
  return item.price_period === 'monthly' ? `${label} / شهر` : label;
}

const BasraLeafletMap = dynamic(() => import('../../components/BasraLeafletMap'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center bg-slate-100 text-slate-600 font-bold text-sm">
      جاري تحميل خريطة شوارع البصرة التفاعلية...
    </div>
  ),
});

const TYPE_LABELS: Record<string, string> = {
  rent: '🔑 للإيجار',
  sale: '🏠 للبيع',
  exit: '⚡ تخارج سريع',
  swap: '🔄 مراوس',
};

const FALLBACK_IMG =
  'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=800&q=80';

export default function ExploreMapPage() {
  const [listings, setListings] = useState<MarketListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState<'all' | 'rent' | 'sale' | 'exit'>('all');
  const [selectedProp, setSelectedProp] = useState<MarketListing | null>(null);
  const [showUpgradeTrap, setShowUpgradeTrap] = useState(false);

  useEffect(() => {
    const fetchListings = async () => {
      setLoading(true);
      const { data } = await supabase
        .from('market_listings')
        .select('*')
        .eq('status', 'active')
        .order('is_vip', { ascending: false })
        .order('created_at', { ascending: false });

      setListings((data as MarketListing[]) || []);
      setLoading(false);
    };
    fetchListings();
  }, []);

  const filtered = useMemo(() => {
    if (filterType === 'all') return listings;
    return listings.filter((item) => item.listing_type === filterType);
  }, [listings, filterType]);

  const handleSelectProperty = (prop: MarketListing) => {
    setSelectedProp(prop);
    setShowUpgradeTrap(false);
    if (
      prop.condition === 'old' ||
      prop.condition === 'skeleton' ||
      (prop.listing_type === 'rent' && prop.currency === 'USD' && prop.price <= 400)
    ) {
      setTimeout(() => setShowUpgradeTrap(true), 900);
    }
  };

  return (
    <main className="h-screen w-full bg-slate-50 flex flex-col overflow-hidden font-sans" dir="rtl">
      <Navbar />

      {/* شريط الفلترة السريع */}
      <div className="bg-white border-b border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0 z-20">
        <div className="flex items-center gap-2 flex-wrap">
          {[
            { id: 'all', label: `الكل (${listings.length})` },
            { id: 'rent', label: '🔑 إيجارات البصرة والشركات' },
            { id: 'sale', label: '🏠 عقارات للبيع' },
            { id: 'exit', label: '⚡ فرص تخارج' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setFilterType(tab.id as 'all' | 'rent' | 'sale' | 'exit');
                setSelectedProp(null);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all ${
                filterType === tab.id
                  ? 'bg-slate-900 text-white shadow'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <Link
          href="/add"
          className="text-xs font-extrabold bg-amber-100 text-amber-900 border border-amber-300 px-3.5 py-2 rounded-xl hover:bg-amber-200 transition-colors"
        >
          ★ ثبّت شقتك بدبوس ذهبي VIP على الخريطة
        </Link>
      </div>

      {/* منطقة العمل المقسّمة */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden relative">
        {/* القائمة الجانبية */}
        <div className="w-full md:w-[390px] lg:w-[430px] bg-white h-[38vh] md:h-full overflow-y-auto border-l border-slate-200 shrink-0 z-10">
          <div className="p-4 sticky top-0 bg-white/95 backdrop-blur-md z-10 border-b border-slate-100">
            <h1 className="text-lg font-black text-slate-900">خريطة عقارات وإيجارات البصرة</h1>
            <p className="text-xs text-slate-500 font-semibold mt-0.5">
              {loading ? 'جاري تحميل العروض...' : `${filtered.length} عرض متاح الآن بأسعار واضحة`}
            </p>
          </div>

          <div className="p-3 space-y-3">
            {!loading && filtered.length === 0 && (
              <div className="text-center py-10 px-4">
                <p className="text-slate-500 font-bold text-sm mb-4">لا توجد عروض في هذا التصنيف حالياً.</p>
                <Link href="/add" className="bg-emerald-600 text-white px-5 py-2.5 rounded-xl font-bold text-xs">
                  أضف أول عقار مجاناً
                </Link>
              </div>
            )}

            {filtered.map((prop) => (
              <div
                key={prop.id}
                onClick={() => handleSelectProperty(prop)}
                className={`flex gap-3 p-3 rounded-2xl cursor-pointer transition-all border-2 ${
                  selectedProp?.id === prop.id
                    ? 'border-emerald-600 bg-emerald-50/70'
                    : prop.is_vip
                    ? 'border-amber-200 bg-amber-50/30 hover:bg-amber-50/60'
                    : 'border-slate-100 hover:bg-slate-50'
                }`}
              >
                <div className="relative w-24 h-24 shrink-0 rounded-xl overflow-hidden bg-slate-200">
                  <img
                    src={prop.image_url || FALLBACK_IMG}
                    alt={prop.title}
                    className="w-full h-full object-cover"
                  />
                  {prop.is_vip && (
                    <span className="absolute top-1 right-1 bg-amber-500 text-white text-[10px] font-black px-1.5 py-0.5 rounded-md">
                      VIP
                    </span>
                  )}
                </div>

                <div className="flex flex-col justify-between flex-1 min-w-0">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-[10px] font-extrabold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md">
                        {TYPE_LABELS[prop.listing_type] || prop.listing_type}
                      </span>
                      <span className="text-[11px] text-slate-500 font-bold truncate">📍 {prop.district}</span>
                    </div>
                    <h2 className="font-extrabold text-slate-900 text-sm line-clamp-1">{prop.title}</h2>
                    <p className="text-[11px] text-slate-500 font-semibold mt-0.5">
                      {prop.area_sqm ? `${prop.area_sqm}م²` : ''}{prop.rooms ? ` • ${prop.rooms} غرف` : ''}
                    </p>
                  </div>

                  <div className="text-base font-black text-emerald-700 mt-1" dir="ltr">
                    <span className="inline-block" dir="rtl">{formatListingPrice(prop)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* الخريطة الحقيقية + نافذة التفاصيل */}
        <div className="flex-1 relative h-[62vh] md:h-full">
          <BasraLeafletMap
            listings={filtered}
            selectedId={selectedProp?.id || null}
            onSelect={handleSelectProperty}
          />

          {selectedProp && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 md:translate-x-0 md:left-5 w-[92%] md:w-[370px] bg-white rounded-3xl shadow-2xl overflow-hidden z-[500] border border-slate-200 max-h-[82%] overflow-y-auto">
              <button
                onClick={() => setSelectedProp(null)}
                className="absolute top-3 left-3 bg-slate-900/75 text-white w-8 h-8 rounded-full flex items-center justify-center hover:bg-slate-900 z-10 font-bold"
              >
                ✕
              </button>

              <div className="relative h-40 w-full bg-slate-200">
                <img
                  src={selectedProp.image_url || FALLBACK_IMG}
                  alt={selectedProp.title}
                  className="w-full h-full object-cover"
                />
                {selectedProp.is_vip && (
                  <span className="absolute top-3 right-3 bg-amber-500 text-white text-xs font-black px-3 py-1 rounded-full shadow">
                    ★ إعلان مميز VIP
                  </span>
                )}
              </div>

              <div className="p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-500">📍 البصرة — {selectedProp.district}</span>
                  <span className="bg-emerald-600 text-white px-3 py-1 rounded-xl font-black text-sm">
                    {formatListingPrice(selectedProp)}
                  </span>
                </div>

                <h3 className="text-lg font-black text-slate-900">{selectedProp.title}</h3>
                {selectedProp.description && (
                  <p className="text-xs text-slate-600 leading-relaxed">{selectedProp.description}</p>
                )}

                <a
                  href={`https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent(
                    `مرحباً عقار مخرج، أنا مهتم بالعرض (${selectedProp.title}) في البصرة - ${selectedProp.district} بسعر ${formatListingPrice(selectedProp)}. أرجو تزويدي بالتفاصيل وفيديو الجولة.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block w-full bg-slate-900 hover:bg-emerald-600 text-white text-center font-extrabold py-3 rounded-xl text-sm transition-colors"
                >
                  💬 تواصل لطلب التفاصيل والحجز
                </a>

                {/* الفخ الذهبي الذكي لتجديد العقارات القديمة */}
                {showUpgradeTrap && (
                  <div className="bg-amber-50 border border-amber-200 p-3.5 rounded-2xl">
                    <div className="flex items-start gap-2.5">
                      <span className="text-xl">💡</span>
                      <div>
                        <h4 className="text-xs font-black text-amber-900 mb-1">تنبيه ذكي لأصحاب الشقق بالبصرة:</h4>
                        <p className="text-[11px] text-slate-700 font-semibold leading-relaxed mb-2.5">
                          الشقق المجددة في {selectedProp.district} تؤجّر لموظفي الشركات والمهندسين بضعف السعر! احسب تكلفة تجديد شقتك واستلم 3 عروض مجانية.
                        </p>
                        <Link
                          href="/services"
                          className="block text-center bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-black py-2 rounded-lg transition-colors"
                        >
                          احسب تكلفة التجديد الآن 🛠️
                        </Link>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}