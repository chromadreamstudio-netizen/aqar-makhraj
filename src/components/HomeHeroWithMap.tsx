'use client';

import { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { ADMIN_WHATSAPP } from '@/lib/basraData';
import type { MarketListing } from '@/components/BasraLeafletMap';

const BasraLeafletMap = dynamic(() => import('@/components/BasraLeafletMap'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex flex-col items-center justify-center bg-slate-900 text-slate-300 text-xs font-bold gap-2">
      <span className="w-6 h-6 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin" />
      <span>جاري تحميل خريطة أحياء البصرة الحية...</span>
    </div>
  ),
});

type HeroMapTab = 'all' | 'sale' | 'compound' | 'rent';

// استبعاد المحافظات الأخرى فقط بدون استبعاد (القبلة - حي بغداد) داخل البصرة
const NON_BASRA_RE =
  /أربيل|اربيل|كوردستان|كردستان|العرصات|الجادرية|الجادريه|المنصور|الكرادة|الكراده|السيدية|سيديه|السليمانية|الموصل|النجف|كربلاء/;

const COMPOUND_RE =
  /مجمع|مدينة\s+.*السكن|الأندلس|الاندلس|شط العرب السكن|بوابة البصرة|أبراج|ابراج|عين البصرة|درة البصرة|السياب|برج البصرة|الأمل|الامل|الآمال|الامال|النرجس|الفرح|الرفاه|الجوهرة|الجوهره|السندباد|ضفاف البصرة|أفق البصرة|افق البصرة|الفردوس|نخيل البصرة/;

function normTail(p?: string | null) {
  return String(p || '').replace(/\D/g, '').slice(-10);
}

function trackMetaEvent(eventName: string, params?: Record<string, string | number>) {
  if (typeof window === 'undefined') return;
  const fbq = (window as unknown as { fbq?: (...args: unknown[]) => void }).fbq;
  if (typeof fbq === 'function') fbq('track', eventName, params || {});
}

function formatPrice(item: MarketListing) {
  const val = Number(item.price || 0);
  const curr = (item.currency || '').trim();
  if (curr === 'USD' || curr === '$') {
    return `$${val.toLocaleString('en-US')}${item.listing_type === 'rent' ? ' / شهر' : ''}`;
  }
  if (curr.includes('مليون') || (item.listing_type !== 'rent' && val > 0 && val < 10000)) {
    return `${val.toLocaleString('en-US')} مليون د.ع`;
  }
  if (val >= 1000000) {
    return `${(val / 1000000).toFixed(val % 1000000 === 0 ? 0 : 1)} مليون د.ع${
      item.listing_type === 'rent' ? ' / شهر' : ''
    }`;
  }
  return `${val.toLocaleString('en-US')} د.ع${item.listing_type === 'rent' ? ' / شهر' : ''}`;
}

export default function HomeHeroWithMap() {
  const [mapListings, setMapListings] = useState<MarketListing[]>([]);
  const [verifiedPhones, setVerifiedPhones] = useState<string[]>([]);
  const [heroTab, setHeroTab] = useState<HeroMapTab>('all');
  const [heroSelected, setHeroSelected] = useState<MarketListing | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      supabase
        .from('market_listings')
        .select('*')
        .eq('status', 'active')
        .order('created_at', { ascending: false })
        .limit(60),
      supabase
        .from('verified_partners')
        .select('phone_number,subscription_expires_at')
        .eq('is_verified', true),
    ]).then(([listRes, partRes]) => {
      if (!active) return;
      if (!listRes.error && listRes.data) {
        const clean = (listRes.data as MarketListing[]).filter(
          (x) => !NON_BASRA_RE.test([x.title, x.district, x.city].join(' '))
        );
        setMapListings(clean);
      }
      if (!partRes.error && partRes.data) {
        const nowMs = Date.now();
        const phones = (
          partRes.data as { phone_number: string; subscription_expires_at?: string | null }[]
        )
          .filter(
            (r) => !r.subscription_expires_at || new Date(r.subscription_expires_at).getTime() > nowMs
          )
          .map((r) => normTail(r.phone_number))
          .filter(Boolean);
        setVerifiedPhones(phones);
      }
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, []);

  const heroMapListings = useMemo(() => {
    if (heroTab === 'all') return mapListings;
    if (heroTab === 'compound') {
      return mapListings.filter(
        (x) => x.listing_type === 'exit' || COMPOUND_RE.test(`${x.title} ${x.district}`)
      );
    }
    return mapListings.filter((x) => x.listing_type === heroTab);
  }, [mapListings, heroTab]);

  const cleanWa = useMemo(() => {
    const raw = String(ADMIN_WHATSAPP || '9647726394755').replace(/[^\d]/g, '');
    return raw.startsWith('07') ? `964${raw.slice(1)}` : raw || '9647726394755';
  }, []);

  const waCustomSearchUrl = `https://wa.me/${cleanWa}?text=${encodeURIComponent(
    'السلام عليكم فريق عقار مخرج بالبصرة، أبحث عن عقار (بيت / أرض / شقة بمجمع) في حي محدد بالبصرة وأريد من فريقكم الميداني توفير أفضل العروض المتوفرة حالياً.'
  )}`;

  const waOwnerFreeUrl = `https://wa.me/${cleanWa}?text=${encodeURIComponent(
    'السلام عليكم فريق عقار مخرج بالبصرة، أنا مالك مباشر وأرغب بنشر عقاري على خريطة أحياء البصرة مجاناً لمدة 3 أشهر بدون أي رسوم مقدمة.'
  )}`;

  const waPartnerFreeUrl = `https://wa.me/${cleanWa}?text=${encodeURIComponent(
    'السلام عليكم إدارة عقار مخرج بالبصرة، نحن مكتب عقار أو إدارة مجمع سكني ونرغب بنشر عروضنا على خريطة أحياء البصرة مجاناً 100% لمدة 3 أشهر بدون أي اشتراك مقدم.'
  )}`;

  return (
    <section className="relative overflow-hidden bg-slate-950 text-white">
      <img
        src="/images/hero-iraq.jpg"
        alt="خريطة أحياء ومجمعات عقارات البصرة — عقار مخرج"
        className="absolute inset-0 w-full h-full object-cover object-center opacity-30"
      />
      <div className="absolute inset-0 bg-gradient-to-l from-slate-950 via-slate-950/90 to-slate-900/80" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-9 items-center">
          {/* العمود الأيمن: العنوان والأزرار الرئيسية */}
          <div className="lg:col-span-6 space-y-5">
            <div className="inline-flex items-center gap-2 bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 px-3.5 py-1.5 rounded-full text-[11px] sm:text-xs font-extrabold">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>73+ حياً صغيراً ومجمعاً بالبصرة • لا للسعر عالخاص • نشر مجاني 3 أشهر</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-black leading-[1.18] tracking-tight">
              كل أحياء ومجمعات البصرة <span className="text-emerald-400">عالخريطة</span>..{' '}
              <span className="text-amber-400">بأسعار معلنة</span> ومتابعة ميدانية!
            </h1>

            <p className="text-slate-300 text-sm sm:text-base lg:text-lg leading-relaxed max-w-xl">
              تصفّح البيوت، الأراضي، والمجمعات السكنية داخل كل حي صغير بالبصرة (الأكوات، حي الموظفين،
              كوت الحجاج، حي بغداد، النرجس، الأمل...) بأسعار واضحة، مع{' '}
              <strong className="text-white">حاسبة تكلفة البناء والترميم مجاناً</strong> وتنسيق مباشر
              مع فريقنا الميداني بالبصرة.
            </p>

            <div className="space-y-2.5 max-w-xl">
              <Link
                href="/explore?type=sale"
                onClick={() => trackMetaEvent('ViewContent', { source: 'hero_explore_primary' })}
                className="flex items-center justify-center gap-2 w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black px-6 py-4 rounded-2xl text-sm sm:text-base shadow-xl shadow-emerald-500/25 transition"
              >
                <span>🗺️ افتح خريطة أحياء البصرة الكاملة (بيع • مجمعات • إيجار)</span>
                <span aria-hidden="true">←</span>
              </Link>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <a
                  href={waCustomSearchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackMetaEvent('Lead', { source: 'hero_custom_subdistrict_request' })}
                  className="w-full text-center bg-white hover:bg-slate-100 text-slate-950 font-black px-4 py-3.5 rounded-2xl text-xs sm:text-sm shadow transition"
                >
                  🎯 اطلب عقارك بالحي الصغير / المجمع
                </a>
                <a
                  href="#calculator"
                  className="w-full text-center bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/40 text-amber-300 font-black px-4 py-3.5 rounded-2xl text-xs sm:text-sm transition"
                >
                  🧮 حاسبة البناء والترميم مجاناً
                </a>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] sm:text-xs font-extrabold">
              <a
                href={waOwnerFreeUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackMetaEvent('Lead', { source: 'hero_free_owner_listing' })}
                className="inline-flex items-center gap-1.5 bg-amber-400 text-slate-950 px-3 py-2 rounded-xl hover:bg-amber-300 transition"
              >
                <span>🏠 مالك مباشر؟ انشر عقارك مجاناً 3 أشهر</span>
              </a>
              <a
                href={waPartnerFreeUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackMetaEvent('Lead', { source: 'hero_free_office_partner' })}
                className="inline-flex items-center gap-1.5 bg-white/10 hover:bg-white/20 border border-white/20 text-white px-3 py-2 rounded-xl transition"
              >
                <span>🏢 مكاتب العقار والمجمعات: نشر مجاني 100% لمدة 3 أشهر</span>
              </a>
            </div>
          </div>

          {/* العمود الأيسر: الخريطة التفاعلية المصغّرة */}
          <div className="lg:col-span-6">
            <div className="bg-slate-900/95 border border-emerald-400/35 rounded-3xl shadow-2xl shadow-emerald-950/60 overflow-hidden backdrop-blur-md">
              <div className="px-4 py-3 bg-slate-900 border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-xs sm:text-sm font-black text-white">
                    خريطة أحياء البصرة المباشرة
                  </span>
                  <span className="text-[10px] font-black bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full">
                    {loading ? '...' : `${heroMapListings.length}+ عرض حي`}
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  {(
                    [
                      { id: 'all', label: 'الكل' },
                      { id: 'sale', label: '🏠 بيع' },
                      { id: 'compound', label: '🏗️ مجمعات' },
                      { id: 'rent', label: '🔑 إيجار' },
                    ] as { id: HeroMapTab; label: string }[]
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setHeroTab(t.id);
                        setHeroSelected(null);
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition ${
                        heroTab === t.id
                          ? 'bg-emerald-500 text-slate-950'
                          : 'bg-white/10 text-slate-300 hover:bg-white/20'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="relative h-[290px] sm:h-[360px] w-full bg-slate-800">
                <BasraLeafletMap
                  listings={heroMapListings}
                  selectedId={heroSelected?.id || null}
                  onSelect={setHeroSelected}
                  verifiedPhones={verifiedPhones}
                />

                {heroSelected && (
                  <div className="absolute bottom-3 left-3 right-3 z-[500] bg-white text-slate-900 rounded-2xl p-3 shadow-2xl border border-slate-200 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[10px] font-extrabold text-slate-500">
                        <span>📍 {heroSelected.district}</span>
                        <span className="text-emerald-700 font-black">
                          • {formatPrice(heroSelected)}
                        </span>
                      </div>
                      <div className="text-xs font-black text-slate-900 truncate mt-0.5">
                        {heroSelected.title}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Link
                        href={`/explore?listing=${heroSelected.id}`}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-black px-3 py-2 rounded-xl whitespace-nowrap"
                      >
                        التفاصيل ←
                      </Link>
                      <button
                        type="button"
                        onClick={() => setHeroSelected(null)}
                        className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold"
                        aria-label="إغلاق"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <Link
                href={`/explore${heroTab === 'all' ? '?type=sale' : `?type=${heroTab}`}`}
                className="flex items-center justify-between px-4 py-3 bg-gradient-to-l from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-slate-950 font-black text-xs sm:text-sm transition"
              >
                <span>🔍 اضغط على أي دبوس للمعاينة أو افتح خريطة الأحياء بالشاشة الكاملة</span>
                <span className="bg-slate-950 text-white px-3 py-1 rounded-xl text-[11px] shrink-0">
                  فتح الخريطة ←
                </span>
              </Link>
            </div>
          </div>
        </div>

        {/* 4 مؤشرات ثقة متطابقة 100% مع النموذج التشغيلي الفعلي */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 mt-8 sm:mt-10">
          {[
            { k: 'بدون «السعر عالخاص»', v: 'أسعار حقيقية معلنة مباشرة على خريطة البصرة' },
            { k: '73+ حياً صغيراً ومجمعاً', v: 'بحث دقيق بالأكوات، الموظفين، كوت الحجاج، والمجمعات' },
            { k: 'نشر مجاني 100% (3 أشهر)', v: 'للملاك والمكاتب والمجمعات بدون أي اشتراك مقدم' },
            { k: 'متابعة ميدانية بالبصرة', v: 'تنسيق مباشر للمعاينة أو البناء والترميم مع فريقنا' },
          ].map((stat) => (
            <div
              key={stat.k}
              className="bg-white/5 border border-white/10 backdrop-blur-md rounded-2xl p-3.5 sm:p-4"
            >
              <div className="text-amber-400 font-black text-sm sm:text-base">{stat.k}</div>
              <div className="text-slate-300 text-[11px] sm:text-xs mt-1 leading-snug">
                {stat.v}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}