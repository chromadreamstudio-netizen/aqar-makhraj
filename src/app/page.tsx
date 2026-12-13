'use client';

import { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import { supabase } from '@/lib/supabase';
import { ADMIN_WHATSAPP } from '@/lib/basraData';
import type { MarketListing } from '@/components/BasraLeafletMap';

const BasraLeafletMap = dynamic(() => import('@/components/BasraLeafletMap'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex flex-col items-center justify-center bg-slate-900 text-slate-300 text-xs font-bold gap-2">
      <span className="w-6 h-6 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin" />
      <span>جاري تحميل خريطة البصرة الحية...</span>
    </div>
  ),
});

type ServiceKey = 'finishing' | 'structure' | 'renovation' | 'solar' | 'izokam' | 'kitchen';
type QualityTier = 'economy' | 'standard' | 'deluxe';
type HeroMapTab = 'all' | 'sale' | 'compound' | 'rent';

interface ServiceConfig {
  label: string;
  shortLabel: string;
  unitLabel: string;
  unitShort: string;
  minQty: number;
  maxQty: number;
  step: number;
  defaultQty: number;
  rates: Record<QualityTier, number>;
  note: string;
}

const SERVICE_CONFIGS: Record<ServiceKey, ServiceConfig> = {
  finishing: {
    label: 'بناء وتسليم مفتاح',
    shortLabel: 'تسليم مفتاح',
    unitLabel: 'مساحة البناء التقريبية (م²)',
    unitShort: 'م²',
    minQty: 50,
    maxQty: 600,
    step: 10,
    defaultQty: 150,
    rates: { economy: 550000, standard: 700000, deluxe: 900000 },
    note: 'يشمل التأسيسات والإنهاءات حسب الدرجة المختارة ويخضع للكشف الموقعي وجدول الكميات.',
  },
  structure: {
    label: 'بناء هيكل أسود (كرستة وعمل)',
    shortLabel: 'بناء هيكل',
    unitLabel: 'ذرعة السقف / المساحة (م²)',
    unitShort: 'م²',
    minQty: 50,
    maxQty: 600,
    step: 10,
    defaultQty: 130,
    rates: { economy: 350000, standard: 425000, deluxe: 500000 },
    note: 'يعتمد التسعير الدقيق بالبصرة على منسوب الدفن ونوع الأساس (طابق أو طابقين).',
  },
  renovation: {
    label: 'ترميم شامل ومعالجة رطوبة',
    shortLabel: 'ترميم ورطوبة',
    unitLabel: 'مساحة البيت أو الشقة (م²)',
    unitShort: 'م²',
    minQty: 50,
    maxQty: 500,
    step: 10,
    defaultQty: 180,
    rates: { economy: 180000, standard: 300000, deluxe: 450000 },
    note: 'الترميم الذي يشمل فطور أو رطوبة يحتاج كشفاً موقعياً لتحديد المعالجة الجذرية.',
  },
  solar: {
    label: 'منظومة طاقة شمسية (لصيف 52°)',
    shortLabel: 'طاقة شمسية',
    unitLabel: 'قدرة المنظومة المطلوبة (أمبير)',
    unitShort: 'أمبير',
    minQty: 5,
    maxQty: 40,
    step: 5,
    defaultQty: 15,
    rates: { economy: 350000, standard: 500000, deluxe: 650000 },
    note: 'الفرق بين الدرجات يعتمد على نوع البطاريات (جل أو ليثيوم) وضمان العاكس.',
  },
  izokam: {
    label: 'عزل سطح إيزوكام ومائي',
    shortLabel: 'عزل إيزوكام',
    unitLabel: 'مساحة السطح (م²)',
    unitShort: 'م²',
    minQty: 50,
    maxQty: 600,
    step: 10,
    defaultQty: 150,
    rates: { economy: 12000, standard: 18000, deluxe: 26000 },
    note: 'يشمل التنظيف والبرايمر وطبقة أو طبقتين حسب نوع العزل والضمان.',
  },
  kitchen: {
    label: 'مطابخ PVC وألمنيوم',
    shortLabel: 'مطابخ PVC',
    unitLabel: 'طول المطبخ (متر طولي)',
    unitShort: 'متر',
    minQty: 3,
    maxQty: 25,
    step: 1,
    defaultQty: 6,
    rates: { economy: 300000, standard: 450000, deluxe: 650000 },
    note: 'يشمل التفصيل والتركيب ويختلف حسب نوع السطح (مرمر/كوارتز) والإكسسوارات.',
  },
};

const TIER_LABELS: Record<QualityTier, { title: string; sub: string }> = {
  economy: { title: 'اقتصادي', sub: 'عملي وبأقل تكلفة' },
  standard: { title: 'وسط معتمد', sub: 'الأكثر طلباً بالبصرة' },
  deluxe: { title: 'ممتاز / VIP', sub: 'مواد درجة أولى' },
};

const BASRA_DISTRICTS = [
  'الجزائر',
  'العشار',
  'الطويسة',
  'الجنينة',
  'النجيبية',
  'شط العرب / التنومة',
  'الزبير',
  'أبي الخصيب',
  'البراضعية',
  'الجمهورية / القبلة',
  'مجمعات البصرة السكنية',
  'منطقة أخرى بالبصرة',
];

const TRUTH_REPORTS = [
  {
    badge: 'تحقيق السندات',
    stat: 'فرق 45%',
    title: 'فخ الطابو الزراعي (سند 25) مقابل الطابو الصرف بالبصرة',
    desc: 'عشرات المشترين يدفعون سعر طابو صرف على عقار زراعي أو فيه تجاوز. افحص نوع السند والسعر الحقيقي لمنطقتك قبل ما تنطي دينار واحد كعربون.',
    cta: 'اطلب الفحص الأولي للسند والسعر',
    href: '/verify',
  },
  {
    badge: 'حقيقة عائد الإيجار',
    stat: '350$ ⬅️ 800$',
    title: 'كيف تضاعف شقة قديمة بالجزائر أو الطويسة إيجارها؟',
    desc: 'شقق قديمة تتأجر بـ 350$ بينما مهندسو الشركات النفطية يدفعون 750$–900$ للشقة المجددة المؤثثة. احسب تكلفة الترميم واحجز كشفاً موقعياً مضبوطاً.',
    cta: 'احسب تكلفة البناء والترميم',
    href: '/services',
  },
  {
    badge: 'حقيقة المجمعات',
    stat: '0% عمولة',
    title: 'لا تفسخ عقد شقتك بالمجمع وتخسر 15% غرامة للشركة!',
    desc: 'بدل خسارة غرامة الفسخ، تنازل عن شقتك بسعر التعاقد القديم عبر نظام البيع الصامت بدون أن ينتشر رقمك للدلالين وبـ 0% عمولة عالبائع.',
    cta: 'اطلب تقييم التنازل أو المراوس',
    href: '/opportunities',
  },
];

const FREE_TOOLS = [
  {
    icon: '🗺️',
    title: 'خريطة كل شبر بالبصرة',
    tag: 'بيع • مجمعات • إيجار',
    desc: 'أسعار حقيقية ومعلنة مباشرة على شوارع ومجمعات البصرة بدون كلمة السعر عالخاص.',
    href: '/explore?type=sale',
  },
  {
    icon: '📐',
    title: 'الفحص الهندسي قبل العربون',
    tag: 'تقرير مصوّر • يبدأ من 75 ألف',
    desc: 'فحص رطوبة، كهرباء، سباكة، وتشققات مع مهندس معتمد قبل ما تدفع دينار واحد عربون.',
    href: '/services/snagging',
  },
  {
    icon: '🧮',
    title: 'حاسبة تكلفة البناء والترميم',
    tag: 'نتيجة فورية • 0% عمولة',
    desc: 'احسب التكلفة التقريبية للبناء والترميم والطاقة الشمسية والمطابخ واطلب كشفاً موقعياً رسمياً.',
    href: '/services',
  },
  {
    icon: '🛡️',
    title: 'شبكة الثقة ومؤشر الأسعار',
    tag: 'فحص أولي مجاني',
    desc: 'افحص نوع السند وقارن السعر العادل لمنطقتك في البصرة خلال 30 ثانية قبل التوقيع.',
    href: '/verify',
  },
];

const NON_BASRA_RE =
  /أربيل|اربيل|كوردستان|كردستان|بغداد|العرصات|الجادرية|الجادريه|المنصور|الكرادة|الكراده|السيدية|سيديه|السليمانية|الموصل|النجف|كربلاء/;
const COMPOUND_RE =
  /مجمع|مدينة\s+.*السكن|مدينة الأندلس|شط العرب السكن|بوابة البصرة|أبراج|ابراج|عين البصرة|درة البصرة|السياب|برج البصرة|الأمل|الامل|الآمال|الامال|النرجس|الفرح|الرفاه|الجوهرة|نخيل البصرة/;

const IQD_PER_USD = 1500;

function formatIqdRangeValue(amount: number): string {
  if (amount >= 1000000) {
    const millions = amount / 1000000;
    return `${millions.toFixed(millions % 1 === 0 ? 0 : 1)} مليون`;
  }
  return `${Math.round(amount / 1000).toLocaleString('en-US')} ألف`;
}

function trackMetaEvent(eventName: string, params?: Record<string, string | number>) {
  if (typeof window === 'undefined') return;
  const fbq = (window as unknown as { fbq?: (...args: unknown[]) => void }).fbq;
  if (typeof fbq === 'function') {
    fbq('track', eventName, params || {});
  }
}

function normTail(p?: string | null) {
  return String(p || '').replace(/\D/g, '').slice(-10);
}

export default function HomePage() {
  const [mapListings, setMapListings] = useState<MarketListing[]>([]);
  const [verifiedPhones, setVerifiedPhones] = useState<string[]>([]);
  const [loadingListings, setLoadingListings] = useState(true);
  const [heroTab, setHeroTab] = useState<HeroMapTab>('all');
  const [heroSelected, setHeroSelected] = useState<MarketListing | null>(null);

  // Instant Cost Calculator State
  const [serviceKey, setServiceKey] = useState<ServiceKey>('finishing');
  const [quantity, setQuantity] = useState<number>(SERVICE_CONFIGS.finishing.defaultQty);
  const [tier, setTier] = useState<QualityTier>('standard');
  const [district, setDistrict] = useState<string>('الجزائر');

  useEffect(() => {
    let active = true;
    setLoadingListings(true);

    Promise.all([
      supabase
        .from('market_listings')
        .select('*')
        .eq('status', 'active')
        .order('is_vip', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(45),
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
        const phones = (partRes.data as { phone_number: string; subscription_expires_at?: string | null }[])
          .filter((p) => !p.subscription_expires_at || new Date(p.subscription_expires_at).getTime() > nowMs)
          .map((p) => normTail(p.phone_number))
          .filter(Boolean);
        setVerifiedPhones(phones);
      }
      setLoadingListings(false);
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

  const previewCards = useMemo(() => mapListings.slice(0, 6), [mapListings]);

  const cleanWhatsApp = useMemo(() => {
    const raw = String(ADMIN_WHATSAPP || '9647726394755').replace(/[^\d]/g, '');
    if (raw.startsWith('07')) return `964${raw.slice(1)}`;
    return raw || '9647726394755';
  }, []);

  const currentService = SERVICE_CONFIGS[serviceKey];

  const handleSelectService = (nextKey: ServiceKey) => {
    setServiceKey(nextKey);
    setQuantity(SERVICE_CONFIGS[nextKey].defaultQty);
  };

  const calcResult = useMemo(() => {
    const safeQty = Math.max(
      currentService.minQty,
      Math.min(currentService.maxQty, Number(quantity) || currentService.defaultQty)
    );
    const baseIqd = safeQty * currentService.rates[tier];
    const minIqd = Math.round(baseIqd * 0.85);
    const maxIqd = Math.round(baseIqd * 1.15);
    const minUsd = Math.round(minIqd / IQD_PER_USD);
    const maxUsd = Math.round(maxIqd / IQD_PER_USD);
    return { safeQty, minIqd, maxIqd, minUsd, maxUsd };
  }, [currentService, quantity, tier]);

  const calculatorWaUrl = useMemo(() => {
    const msg = [
      'السلام عليكم فريق عقار مَخْرَج — البصرة، استخدمت حاسبة التكلفة وأرغب بترتيب كشف موقعي وعرض سعر رسمي:',
      `• نوع العمل: ${currentService.label}`,
      `• المنطقة: ${district}`,
      `• المساحة / الحجم: ${calcResult.safeQty} ${currentService.unitShort}`,
      `• المستوى المطلوب: ${TIER_LABELS[tier].title}`,
      `• التقدير الأولي بالحاسبة: ${formatIqdRangeValue(calcResult.minIqd)} – ${formatIqdRangeValue(calcResult.maxIqd)} د.ع`,
    ].join('\n');
    return `https://wa.me/${cleanWhatsApp}?text=${encodeURIComponent(msg)}`;
  }, [cleanWhatsApp, currentService, district, calcResult, tier]);

  const waVoiceUrl = `https://wa.me/${cleanWhatsApp}?text=${encodeURIComponent(
    'السلام عليكم فريق عقار مخرج بالبصرة، أريد استشارة سريعة حول عقار أو خدمة:'
  )}`;

  const waVipOwnerUrl = `https://wa.me/${cleanWhatsApp}?text=${encodeURIComponent(
    'السلام عليكم فريق عقار مخرج، أنا مالك مباشر وأرغب بتثبيت عقاري بدبوس ذهبي VIP على خريطة البصرة بـ 25 ألف دينار لمدة 14 يوماً عبر سوبر كي.'
  )}`;

  const waOfficePartnerUrl = `https://wa.me/${cleanWhatsApp}?text=${encodeURIComponent(
    'السلام عليكم إدارة عقار مخرج بالبصرة، نحن مكتب عقار أو إدارة مجمع سكني ونرغب بحجز مقعدنا المعتمد على خريطة البصرة بنظام التجربة المجانية 7 أيام و0% عمولة بيع.'
  )}`;

  const formatPrice = (item: MarketListing) => {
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
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 overflow-x-hidden" dir="rtl">
      <Navbar />

      {/* 1) HERO SECTION WITH LIVE INTERACTIVE BASRA MINI-MAP */}
      <section className="relative overflow-hidden bg-slate-950 text-white">
        <img
          src="/images/hero-iraq.jpg"
          alt="خريطة ومجمعات عقارات البصرة — عقار مخرج"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-30"
        />
        <div className="absolute inset-0 bg-gradient-to-l from-slate-950 via-slate-950/90 to-slate-900/80" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-9 items-center">
            {/* RIGHT COLUMN: VALUE PROP + PRIMARY CTAS */}
            <div className="lg:col-span-6 space-y-5">
              <div className="inline-flex items-center gap-2 bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 px-3.5 py-1.5 rounded-full text-[11px] sm:text-xs font-extrabold">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>خريطة كل شبر بالبصرة • لا للسعر عالخاص • 0% عمولة على المواطن</span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-black leading-[1.18] tracking-tight">
                كل عقارات البصرة <span className="text-emerald-400">عالخريطة</span>..{' '}
                <span className="text-amber-400">بأسعار معلنة</span> وحماية قبل العربون!
              </h1>

              <p className="text-slate-300 text-sm sm:text-base lg:text-lg leading-relaxed max-w-xl">
                تصفّح البيوت، الأراضي، المجمعات السكنية، والإيجارات بأسعارها الحقيقية مباشرة على خريطة
                البصرة — وتواصل مع المكاتب المعتمدة والملاك المباشرين، مع{' '}
                <strong className="text-white">فحص هندسي قبل العربون</strong> وحاسبة تكلفة فورية.
              </p>

              {/* PRIMARY CTA STACK */}
              <div className="space-y-2.5 max-w-xl">
                <Link
                  href="/explore?type=sale"
                  onClick={() => trackMetaEvent('ViewContent', { source: 'hero_explore_primary' })}
                  className="flex items-center justify-center gap-2 w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black px-6 py-4 rounded-2xl text-sm sm:text-base shadow-xl shadow-emerald-500/25 transition"
                >
                  <span>🗺️ افتح خريطة البصرة الكاملة (بيع • مجمعات • إيجار)</span>
                  <span aria-hidden="true">←</span>
                </Link>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <Link
                    href="/services/snagging"
                    className="w-full text-center bg-white hover:bg-slate-100 text-slate-950 font-black px-4 py-3.5 rounded-2xl text-xs sm:text-sm shadow transition"
                  >
                    📐 الفحص الهندسي قبل العربون
                  </Link>
                  <a
                    href="#calculator"
                    className="w-full text-center bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/40 text-amber-300 font-black px-4 py-3.5 rounded-2xl text-xs sm:text-sm transition"
                  >
                    🧮 حاسبة البناء والترميم مجاناً
                  </a>
                </div>
              </div>

              {/* QUICK LINKS FOR TRACKS 1, 2, 3 */}
              <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] sm:text-xs font-extrabold">
                <a
                  href={waVipOwnerUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackMetaEvent('Lead', { source: 'hero_vip_owner' })}
                  className="inline-flex items-center gap-1.5 bg-amber-400 text-slate-950 px-3 py-2 rounded-xl hover:bg-amber-300 transition"
                >
                  <span>★ مالك مباشر؟ ثبّت عقارك VIP بـ 25 ألف</span>
                </a>
                <a
                  href={waOfficePartnerUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackMetaEvent('Lead', { source: 'hero_b2b_partner' })}
                  className="inline-flex items-center gap-1.5 bg-white/10 hover:bg-white/20 border border-white/20 text-white px-3 py-2 rounded-xl transition"
                >
                  <span>🏢 مكاتب العقار والمجمعات: احجز مقعدك (7 أيام مجاناً)</span>
                </a>
              </div>
            </div>

            {/* LEFT COLUMN: LIVE INTERACTIVE MINI-MAP SHOWCASE */}
            <div className="lg:col-span-6">
              <div className="bg-slate-900/95 border border-emerald-400/35 rounded-3xl shadow-2xl shadow-emerald-950/60 overflow-hidden backdrop-blur-md">
                {/* MINI-MAP TOP BAR */}
                <div className="px-4 py-3 bg-slate-900 border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="text-xs sm:text-sm font-black text-white">
                      خريطة البصرة المباشرة
                    </span>
                    <span className="text-[10px] font-black bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full">
                      {loadingListings ? '...' : `${heroMapListings.length}+ عرض حي`}
                    </span>
                  </div>

                  {/* QUICK FILTER PILLS */}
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

                {/* INTERACTIVE MAP VIEWPORT */}
                <div className="relative h-[290px] sm:h-[360px] w-full bg-slate-800">
                  <BasraLeafletMap
                    listings={heroMapListings}
                    selectedId={heroSelected?.id || null}
                    onSelect={setHeroSelected}
                    verifiedPhones={verifiedPhones}
                  />

                  {/* FLOATING SELECTED PIN PREVIEW */}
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
                          aria-label="إغلاق المعاينة"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* MINI-MAP BOTTOM ACTION BAR */}
                <Link
                  href={`/explore${heroTab === 'all' ? '?type=sale' : `?type=${heroTab}`}`}
                  className="flex items-center justify-between px-4 py-3 bg-gradient-to-l from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-slate-950 font-black text-xs sm:text-sm transition"
                >
                  <span>🔍 اضغط على أي دبوس للمعاينة أو افتح الخريطة بالشاشة الكاملة</span>
                  <span className="bg-slate-950 text-white px-3 py-1 rounded-xl text-[11px] shrink-0">
                    فتح الخريطة ←
                  </span>
                </Link>
              </div>
            </div>
          </div>

          {/* 4 TRUST METRICS */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 mt-8 sm:mt-10">
            {[
              { k: 'بدون عالخاص', v: 'أسعار حقيقية معلنة مباشرة على خريطة البصرة' },
              { k: 'مقعدان فقط لكل حي', v: 'مكاتب ومجمعات موثّقة بعمولة 0% على البيع' },
              { k: 'فحص هندسي قبل العربون', v: 'تقرير مصوّر للرطوبة والكهرباء والسباكة والسطح' },
              { k: 'دفع آمن عبر سوبر كي', v: 'تفعيل فوري لدبوس VIP الذهبي بـ 25 ألف / 14 يوم' },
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

      {/* 2) INSTANT BASRA COST CALCULATOR */}
      <section id="calculator" className="scroll-mt-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-5 sm:-mt-7 relative z-10">
        <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl overflow-hidden">
          <div className="bg-slate-900 text-white px-5 sm:px-8 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-2 text-amber-400 text-xs font-black mb-1">
                <span>🧮 حاسبة التكلفة الفورية — البصرة 2026</span>
                <span className="bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full">مجانية 100%</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black">
                اعرف التكلفة التقريبية لبيتك قبل ما يسعّرلك أي مقاول!
              </h2>
            </div>
            <Link
              href="/services"
              className="text-xs sm:text-sm font-extrabold text-amber-300 hover:text-amber-200 underline shrink-0"
            >
              فتح صفحة الخدمات الكاملة (/services) ←
            </Link>
          </div>

          <div className="p-5 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            <div className="lg:col-span-7 space-y-5">
              <div>
                <label className="block text-xs sm:text-sm font-black text-slate-800 mb-2.5">
                  1. اختر نوع العمل المطلوب:
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {(Object.keys(SERVICE_CONFIGS) as ServiceKey[]).map((key) => {
                    const active = serviceKey === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => handleSelectService(key)}
                        className={`px-3 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold border text-right transition ${
                          active
                            ? 'bg-slate-900 text-amber-400 border-slate-900 shadow-md'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-emerald-400'
                        }`}
                      >
                        {SERVICE_CONFIGS[key].shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4">
                  <div className="flex items-center justify-between mb-2">
                    <label htmlFor="calc-qty" className="text-xs font-black text-slate-700">
                      2. {currentService.unitLabel}
                    </label>
                    <span className="text-sm font-black text-emerald-700">
                      {calcResult.safeQty} {currentService.unitShort}
                    </span>
                  </div>
                  <input
                    id="calc-qty"
                    type="range"
                    min={currentService.minQty}
                    max={currentService.maxQty}
                    step={currentService.step}
                    value={calcResult.safeQty}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    className="w-full accent-emerald-600 cursor-pointer"
                  />
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-500">أو اكتب الرقم بدقة:</span>
                    <input
                      type="number"
                      min={currentService.minQty}
                      max={currentService.maxQty}
                      value={quantity}
                      onChange={(e) => setQuantity(Number(e.target.value))}
                      className="w-24 bg-white border border-slate-300 rounded-lg px-2.5 py-1 text-sm font-black text-slate-900 text-center"
                    />
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-col justify-between">
                  <label htmlFor="calc-district" className="text-xs font-black text-slate-700 mb-2">
                    3. المنطقة بالبصرة:
                  </label>
                  <select
                    id="calc-district"
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2.5 text-sm font-bold text-slate-900 focus:outline-none focus:border-emerald-500"
                  >
                    {BASRA_DISTRICTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                  <p className="text-[11px] text-slate-500 mt-2">
                    نرتّبلك كشفاً موقعياً مع مقاولنا المعتمد داخل منطقتك.
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-xs sm:text-sm font-black text-slate-800 mb-2.5">
                  4. مستوى الكرستة والشغل:
                </label>
                <div className="grid grid-cols-3 gap-2.5">
                  {(Object.keys(TIER_LABELS) as QualityTier[]).map((t) => {
                    const active = tier === t;
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setTier(t)}
                        className={`p-3 rounded-2xl border text-center transition ${
                          active
                            ? 'bg-emerald-50 border-emerald-600 text-emerald-950 shadow-sm'
                            : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        <div className="text-xs sm:text-sm font-black">{TIER_LABELS[t].title}</div>
                        <div className="text-[10px] sm:text-xs text-slate-500 mt-0.5">
                          {TIER_LABELS[t].sub}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 bg-slate-950 text-white rounded-3xl p-5 sm:p-6 border border-emerald-500/35 shadow-xl space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-emerald-300 bg-emerald-500/15 px-3 py-1 rounded-full">
                  التكلفة التقديرية (نطاق ±15%)
                </span>
                <span className="text-xs text-slate-400 font-bold">📍 {district}</span>
              </div>

              <div className="bg-white/5 border border-white/10 rounded-2xl p-4 text-center">
                <div className="text-xs text-slate-300 mb-1">
                  {currentService.label} • {calcResult.safeQty} {currentService.unitShort} ({TIER_LABELS[tier].title})
                </div>
                <div className="text-2xl sm:text-3xl font-black text-amber-400 tracking-tight">
                  {formatIqdRangeValue(calcResult.minIqd)} – {formatIqdRangeValue(calcResult.maxIqd)} د.ع
                </div>
                <div className="text-xs sm:text-sm font-bold text-emerald-300 mt-1.5">
                  ≈ ${calcResult.minUsd.toLocaleString('en-US')} – ${calcResult.maxUsd.toLocaleString('en-US')} دولار أمريكي
                </div>
              </div>

              <p className="text-[11px] sm:text-xs text-slate-300 leading-relaxed">
                ℹ️ {currentService.note}
              </p>

              <div className="space-y-2.5 pt-1">
                <a
                  href={calculatorWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    trackMetaEvent('Lead', {
                      content_name: currentService.label,
                      district,
                      value: calcResult.minUsd,
                      currency: 'USD',
                    })
                  }
                  className="block w-full text-center bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black py-3.5 px-4 rounded-2xl text-sm shadow-lg transition"
                >
                  💬 احجز كشفاً موقعياً وعرض سعر رسمي (واتساب)
                </a>
                <Link
                  href="/services"
                  className="block w-full text-center bg-white/10 hover:bg-white/20 border border-white/20 text-white font-extrabold py-3 px-4 rounded-2xl text-xs sm:text-sm transition"
                >
                  سجّل طلبك التفصيلي في صفحة الخدمات ←
                </Link>
              </div>

              <div className="border-t border-white/10 pt-3 grid grid-cols-3 gap-2 text-center text-[10px] sm:text-[11px] text-slate-300 font-bold">
                <div>1. ترسل المواصفات</div>
                <div>2. كشف موقعي معتمد</div>
                <div>3. عرض سعر بلا عمولة</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3) FREE TOOLS + TWO FLAGSHIP MARKET GAPS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-7">
          <div>
            <span className="text-emerald-700 font-black text-xs uppercase tracking-wider bg-emerald-100 px-3 py-1 rounded-full">
              منظومة الحماية والأدوات الذكية
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-3">
              أدواتك الذكية قبل ما تنطي دينار واحد
            </h2>
          </div>
          <Link href="/pricing" className="text-sm font-extrabold text-emerald-700 hover:underline">
            قارن بين المجاني وباقات المكاتب وVIP ←
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {FREE_TOOLS.map((tool) => (
            <Link
              key={tool.href}
              href={tool.href}
              className="group bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 hover:border-emerald-400 hover:shadow-xl transition flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3.5">
                  <span className="text-3xl">{tool.icon}</span>
                  <span className="text-[11px] font-black bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-full">
                    {tool.tag}
                  </span>
                </div>
                <h3 className="text-lg font-black text-slate-900 group-hover:text-emerald-700 transition mb-2">
                  {tool.title}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">{tool.desc}</p>
              </div>
              <div className="mt-4 text-xs font-black text-emerald-700 group-hover:-translate-x-1 transition">
                ابدأ الآن ←
              </div>
            </Link>
          ))}
        </div>

        {/* FLAGSHIP GRID: SNAGGING + GROUP BUYING */}
        <div className="mt-7 grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-slate-950 text-white rounded-3xl overflow-hidden border border-emerald-500/35 shadow-2xl relative flex flex-col justify-between">
            <img
              src="/images/buyer-iraq.jpg"
              alt="الفحص الهندسي واستلام العقارات قبل الشراء في البصرة"
              loading="lazy"
              className="absolute inset-0 w-full h-full object-cover opacity-20"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/90 to-slate-950/75" />

            <div className="relative p-6 sm:p-8 flex-1 flex flex-col justify-between space-y-5">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-black bg-emerald-400 text-slate-950 px-3 py-1 rounded-full">
                    📐 الفحص الهندسي قبل العربون — Snagging
                  </span>
                  <span className="text-[11px] font-extrabold text-emerald-300 bg-emerald-500/15 border border-emerald-400/30 px-2.5 py-1 rounded-full">
                    يبدأ من 75,000 د.ع
                  </span>
                </div>
                <h3 className="text-xl sm:text-2xl font-black leading-snug">
                  اكشف عيوب البيت المخفية قبل ما تنطي العربون
                </h3>
                <p className="text-slate-300 text-sm leading-relaxed">
                  فحص ميداني دقيق لكشف الرطوبة والتسريبات وتأسيسات الكهرباء والسباكة والتشققات والسطح،
                  مع تقرير مصوّر واضح يحمي قرارك أو يمنحك قوة للتفاوض وتخفيض السعر.
                </p>
                <div className="flex flex-wrap gap-2 text-[11px] font-bold text-slate-200">
                  <span className="bg-white/10 px-2.5 py-1 rounded-lg">💧 كشف الرطوبة والسباكة</span>
                  <span className="bg-white/10 px-2.5 py-1 rounded-lg">⚡ فحص أحمال الكهرباء</span>
                  <span className="bg-amber-400/15 text-amber-300 border border-amber-400/30 px-2.5 py-1 rounded-lg">
                    📋 تقرير مصوّر قبل التوقيع
                  </span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <Link
                  href="/services/snagging"
                  className="flex-1 text-center bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black py-3.5 px-4 rounded-2xl text-sm shadow-lg transition"
                >
                  احجز الفحص الهندسي الآن ←
                </Link>
                <Link
                  href="/services/snagging#sample-report"
                  className="text-center bg-white/10 hover:bg-white/20 border border-white/20 text-white font-extrabold py-3.5 px-4 rounded-2xl text-xs sm:text-sm transition"
                >
                  نموذج التقرير
                </Link>
              </div>
            </div>
          </div>

          <div className="bg-slate-950 text-white rounded-3xl overflow-hidden border border-amber-400/45 shadow-2xl relative flex flex-col justify-between">
            <img
              src="/images/vip-iraq.jpg"
              alt="أفواج الشراء الجماعي للعقارات والمجمعات السكنية في البصرة"
              loading="lazy"
              className="absolute inset-0 w-full h-full object-cover opacity-20"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/90 to-slate-950/75" />

            <div className="relative p-6 sm:p-8 flex-1 flex flex-col justify-between space-y-5">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-black bg-amber-400 text-slate-950 px-3 py-1 rounded-full">
                    🤝 أفواج الشراء الجماعي بالبصرة
                  </span>
                  <span className="text-[11px] font-extrabold text-amber-300 bg-amber-400/15 border border-amber-400/30 px-2.5 py-1 rounded-full">
                    حجز مجاني بدون التزام
                  </span>
                </div>
                <h3 className="text-xl sm:text-2xl font-black leading-snug">
                  لا تشتري بسعر المفرد.. اشتري بسعر الجملة ووفّر 12% - 15%
                </h3>
                <p className="text-slate-300 text-sm leading-relaxed">
                  نجمع 8 إلى 12 مشترياً جاداً في فوج واحد لندخل على المطورين بقوة شرائية تتجاوز
                  المليون دولار وننتزع خصماً حقيقياً يصل إلى 15,000$ على الوحدة مع فحص السند والبناء.
                </p>
                <div className="flex flex-wrap gap-2 text-[11px] font-bold text-slate-200">
                  <span className="bg-white/10 px-2.5 py-1 rounded-lg">🏢 شقق مجمعات البصرة</span>
                  <span className="bg-white/10 px-2.5 py-1 rounded-lg">🏡 دور شط العرب</span>
                  <span className="bg-emerald-500/15 text-emerald-300 border border-emerald-400/30 px-2.5 py-1 rounded-lg">
                    💰 0 د.ع رسوم تسجيل المقعد
                  </span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <Link
                  href="/group-buying"
                  className="flex-1 text-center bg-amber-400 hover:bg-amber-300 text-slate-950 font-black py-3.5 px-4 rounded-2xl text-sm shadow-lg transition"
                >
                  تصفح الأفواج واحسب توفيرك ←
                </Link>
                <Link
                  href="/group-buying#join-group-form"
                  className="text-center bg-white/10 hover:bg-white/20 border border-white/20 text-white font-extrabold py-3.5 px-4 rounded-2xl text-xs sm:text-sm transition"
                >
                  احجز مقعدك
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4) LIVE BASRA LISTINGS PREVIEW */}
      {(loadingListings || previewCards.length > 0) && (
        <section className="bg-white border-y border-slate-200 py-12 sm:py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
              <div>
                <span className="text-amber-700 font-black text-xs bg-amber-100 px-3 py-1 rounded-full">
                  🗺️ خريطة البصرة الحية
                </span>
                <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-3">
                  أحدث العقارات والإيجارات والأراضي بأسعار معلنة
                </h2>
              </div>
              <Link
                href="/explore?type=sale"
                className="inline-flex items-center justify-center bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-sm px-5 py-3 rounded-xl transition"
              >
                افتح الخريطة التفاعلية الكاملة ←
              </Link>
            </div>

            {loadingListings ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="bg-slate-100 rounded-3xl overflow-hidden border border-slate-200 animate-pulse"
                  >
                    <div className="h-48 bg-slate-200" />
                    <div className="p-5 space-y-3">
                      <div className="h-5 w-1/2 bg-slate-200 rounded" />
                      <div className="h-4 w-3/4 bg-slate-200 rounded" />
                      <div className="h-3 w-2/3 bg-slate-200 rounded" />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
                {previewCards.map((item) => (
                  <Link
                    key={item.id}
                    href={`/explore?listing=${item.id}`}
                    className="group bg-slate-50 rounded-3xl overflow-hidden border border-slate-200 hover:border-emerald-400 hover:shadow-lg transition"
                  >
                    <div className="relative h-48 overflow-hidden bg-slate-200">
                      <img
                        src={item.image_url || '/images/hero-iraq.jpg'}
                        alt={`${item.title} — ${item.district} البصرة`}
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = '/images/hero-iraq.jpg';
                        }}
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                      />
                      <div className="absolute top-3 right-3 flex gap-1.5">
                        {item.is_vip && (
                          <span className="bg-amber-400 text-slate-950 text-xs font-black px-3 py-1 rounded-full shadow">
                            ★ VIP مثبّت
                          </span>
                        )}
                        <span className="bg-slate-900/85 text-white text-xs font-bold px-3 py-1 rounded-full">
                          📍 {item.district}
                        </span>
                      </div>
                    </div>
                    <div className="p-5">
                      <div className="text-emerald-700 font-black text-xl mb-1">
                        {formatPrice(item)}
                      </div>
                      <h3 className="font-extrabold text-slate-900 text-base line-clamp-1 mb-2">
                        {item.title}
                      </h3>
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-500 flex-wrap">
                        {item.area_sqm ? <span>📐 {item.area_sqm} م²</span> : null}
                        {item.rooms ? <span>• 🛏️ {item.rooms} غرف</span> : null}
                        {item.property_category ? <span>• {item.property_category}</span> : null}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* 5) THREE VISUAL CARDS (BUYER / DIRECT VIP OWNER / OFFICES & DEVELOPERS) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
          <span className="text-slate-700 font-black text-xs bg-slate-200 px-3 py-1 rounded-full">
            حلول ذكية لكل أطراف السوق العراقي
          </span>
          <h2 className="text-2xl sm:text-4xl font-black text-slate-900 mt-3">
            مسارات مصمّمة لسوق البصرة.. بوضوح تام
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-7">
          {/* BUYER CARD */}
          <div className="bg-white rounded-3xl overflow-hidden border border-slate-200 shadow-sm hover:shadow-xl transition flex flex-col">
            <div className="relative h-52 sm:h-56 overflow-hidden">
              <img
                src="/images/buyer-iraq.jpg"
                alt="خدمات المشتري والمستأجر والمغترب في البصرة"
                loading="lazy"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent" />
              <div className="absolute bottom-4 right-4 left-4 text-white">
                <span className="text-xs font-black bg-emerald-500 text-slate-950 px-2.5 py-1 rounded-full">
                  للمشتري والمستأجر والمغترب
                </span>
                <h3 className="text-xl font-black mt-2">اشتري وأجّر بأمان كامل</h3>
              </div>
            </div>
            <div className="p-6 flex-1 flex flex-col justify-between">
              <ul className="space-y-2.5 text-sm text-slate-700 font-medium mb-6">
                <li>✓ <strong>خريطة الأسعار المعلنة:</strong> تصفّح البيوت والأراضي والشقق بدون «السعر عالخاص».</li>
                <li>✓ <strong>الفحص الهندسي قبل العربون:</strong> كشف الرطوبة والكهرباء والسباكة بتقرير مصوّر.</li>
                <li>✓ <strong>مخرج لوجستيك:</strong> نقل أثاث وعفش بأسعار واضحة داخل البصرة.</li>
                <li>✓ <strong>أفواج الشراء الجماعي:</strong> خصم جملة يصل 12% - 15% من المطورين.</li>
              </ul>
              <Link
                href="/explore?type=sale"
                className="block text-center bg-emerald-600 hover:bg-emerald-700 text-white font-black py-3.5 rounded-2xl text-sm transition"
              >
                افتح خريطة البصرة الآن ←
              </Link>
            </div>
          </div>

          {/* DIRECT OWNER VIP CARD */}
          <div className="bg-white rounded-3xl overflow-hidden border border-slate-200 shadow-sm hover:shadow-xl transition flex flex-col">
            <div className="relative h-52 sm:h-56 overflow-hidden">
              <img
                src="/images/seller-iraq.jpg"
                alt="خدمات المالك المباشر والبائع في البصرة"
                loading="lazy"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent" />
              <div className="absolute bottom-4 right-4 left-4 text-white">
                <span className="text-xs font-black bg-amber-400 text-slate-950 px-2.5 py-1 rounded-full">
                  للمالك المباشر (بيع وإيجار)
                </span>
                <h3 className="text-xl font-black mt-2">ثبّت عقارك بدبوس ذهبي VIP</h3>
              </div>
            </div>
            <div className="p-6 flex-1 flex flex-col justify-between">
              <ul className="space-y-2.5 text-sm text-slate-700 font-medium mb-6">
                <li>★ <strong>دبوس ذهبي أعلى الخريطة:</strong> لمدة 14 يوماً بـ 25,000 د.ع فقط عبر سوبر كي.</li>
                <li>✓ <strong>برقم واتسابك المباشر:</strong> بدون أي عمولة بيع أو إيجار (0% دلالية).</li>
                <li>✓ <strong>للبيع والإيجار معاً:</strong> بيوت، شقق، أراضي، ومحلات تجارية بالبصرة.</li>
                <li>✓ <strong>البيع الصامت والتنازل:</strong> لشقق الأقساط بالمجمعات بخصوصية تامة.</li>
              </ul>
              <a
                href={waVipOwnerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="block text-center bg-slate-900 hover:bg-amber-500 hover:text-slate-950 text-white font-black py-3.5 rounded-2xl text-sm transition"
              >
                ★ ثبّت عقارك VIP الآن (25 ألف) ←
              </a>
            </div>
          </div>

          {/* OFFICES & COMPOUNDS B2B CARD */}
          <div className="bg-slate-950 text-white rounded-3xl overflow-hidden border border-amber-500/40 shadow-xl flex flex-col">
            <div className="relative h-52 sm:h-56 overflow-hidden">
              <img
                src="/images/vip-iraq.jpg"
                alt="مكاتب العقار والمجمعات السكنية المعتمدة في البصرة"
                loading="lazy"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent" />
              <div className="absolute bottom-4 right-4 left-4">
                <span className="text-xs font-black bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 px-2.5 py-1 rounded-full">
                  شركاء الخريطة المعتمدون (0% عمولة بيع)
                </span>
                <h3 className="text-xl font-black mt-2">لمكاتب العقار والمجمعات السكنية</h3>
              </div>
            </div>
            <div className="p-6 flex-1 flex flex-col justify-between">
              <ul className="space-y-2.5 text-sm text-slate-200 font-medium mb-6">
                <li>🏢 <strong>مقعد المكتب المعتمد:</strong> حد أقصى مكتبين لكل حي — 150 ألف د.ع/شهرياً بعد تجربة 7 أيام مجانية.</li>
                <li>🏗️ <strong>دبوس المجمع السكني:</strong> عرض النماذج والأقساط — 300$/شهرياً (450 ألف د.ع) بعد تجربة 7 أيام.</li>
                <li>✓ <strong>رقمك المباشر وشارة التوثيق:</strong> نستقبل المشترين الجادين ونحوّلهم لك بلا مشاركة دلالية.</li>
                <li>✓ <strong>تفعيل فوري عبر سوبر كي:</strong> أو نقداً بمقر المبيعات للمجمعات.</li>
              </ul>
              <a
                href={waOfficePartnerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="block text-center bg-amber-400 hover:bg-amber-300 text-slate-950 font-black py-3.5 rounded-2xl text-sm transition"
              >
                احجز مقعد منطقتك (تجربة 7 أيام مجاناً) ←
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 6) BOLD INVESTIGATIVE TRUTH SECTION */}
      <section className="bg-slate-900 text-white py-14 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-9">
            <span className="text-amber-400 font-black text-xs uppercase tracking-wider bg-amber-400/10 border border-amber-400/30 px-3 py-1 rounded-full">
              تقارير الحقيقة — بلا مجاملة
            </span>
            <h2 className="text-2xl sm:text-4xl font-black mt-3">
              أرقام حقيقية لا الدلال يگولك عليها ولا إعلان المطور
            </h2>
            <p className="text-slate-300 mt-3 text-sm sm:text-base">
              إحنا ما نبيعك حچي ووعود؛ نحسبلك الفرق الحقيقي بالأرقام حتى تحمي تعبك وتاخذ قرارك وإنت مفتّح عينك.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
            {TRUTH_REPORTS.map((rep) => (
              <div
                key={rep.title}
                className="bg-slate-800/80 border border-slate-700 rounded-3xl p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-xs font-extrabold text-emerald-300 bg-emerald-500/15 px-3 py-1 rounded-full">
                      {rep.badge}
                    </span>
                    <span className="text-amber-400 font-black text-lg">{rep.stat}</span>
                  </div>
                  <h3 className="text-lg font-black leading-snug mb-3">{rep.title}</h3>
                  <p className="text-sm text-slate-300 leading-relaxed mb-6">{rep.desc}</p>
                </div>
                <Link
                  href={rep.href}
                  className="inline-flex items-center justify-center bg-white/10 hover:bg-emerald-500 hover:text-slate-950 text-white font-extrabold text-sm py-3 px-4 rounded-xl transition"
                >
                  {rep.cta} ←
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7) SUPERQI PRICING BANNER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="bg-gradient-to-l from-emerald-700 via-emerald-800 to-slate-950 rounded-3xl p-7 sm:p-12 text-white shadow-2xl flex flex-col lg:flex-row items-start lg:items-center justify-between gap-7">
          <div className="max-w-2xl">
            <span className="inline-block bg-amber-400 text-slate-950 font-black text-xs px-3 py-1 rounded-full mb-3">
              نظام الباقات والتوثيق — سوبر كي (SuperQi)
            </span>
            <h2 className="text-2xl sm:text-4xl font-black leading-tight">
              مجاني للمواطن.. ومقاعد حصرية للمكاتب والمجمعات بدون عمولة بيع
            </h2>
            <p className="text-emerald-100 mt-3 text-sm sm:text-base">
              تصفّح الخريطة مجاناً، أو ثبّت عقارك الشخصي بدبوس VIP الذهبي بـ 25 ألف دينار لمدة 14 يوماً، أو احجز مقعد مكتبك المعتمد بـ 150 ألف شهرياً بعد تجربة 7 أيام مجانية.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 shrink-0 w-full lg:w-auto">
            <Link
              href="/pricing"
              className="w-full sm:w-auto text-center bg-amber-400 hover:bg-amber-300 text-slate-950 font-black px-7 py-4 rounded-2xl text-base shadow-lg transition"
            >
              شاهد الباقات والأسعار ←
            </Link>
            <a
              href={waVoiceUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackMetaEvent('Contact', { source: 'pricing_banner_whatsapp' })}
              className="w-full sm: