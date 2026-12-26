'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import HomeHeroWithMap from '@/components/HomeHeroWithMap';
import { supabase } from '@/lib/supabase';
import { ADMIN_WHATSAPP } from '@/lib/basraData';

interface MarketListing {
  id: string;
  title: string;
  listing_type: string;
  district: string;
  property_category: string;
  area_sqm: number;
  rooms: number;
  price: number;
  currency: string;
  price_period: string;
  image_url: string;
}

type ServiceKey = 'finishing' | 'structure' | 'renovation' | 'solar' | 'izokam' | 'kitchen';
type QualityTier = 'economy' | 'standard' | 'deluxe';

interface ServiceConfig {
  label: string;
  shortLabel: string;
  unitLabel: string;
  unitShort: string;
  minQty: number;
  maxQty: number;
  step: number;
  defaultQty: number;
  rates: Record<QualityTier, number>; // بالدينار العراقي لكل وحدة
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
    note: 'يشمل التأسيسات والإنهاءات حسب الدرجة المختارة ويخضع لجدول الكميات والكشف الموقعي.',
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
    note: 'الترميم الذي يشمل فطور أو رطوبة وأملاح يحتاج كشفاً ميدانياً لتحديد المعالجة الجذرية.',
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
  deluxe: { title: 'ممتاز / درجة أولى', sub: 'مواد فاخرة وتشطيب عالٍ' },
};

const BASRA_DISTRICT_GROUPS: { group: string; items: string[] }[] = [
  {
    group: 'شط العرب والتنومة',
    items: [
      'شط العرب - الأكوات الثالثة',
      'شط العرب - الأكوات الثانية',
      'شط العرب - الأكوات الأولى',
      'شط العرب - حي الموظفين',
      'شط العرب - الفيحاء',
      'شط العرب - باب الهوى',
      'شط العرب - الصالحية',
      'شط العرب - العجيراوية الشمالية',
      'شط العرب - مقاطعة الأساتذة',
      'التنومة',
    ],
  },
  {
    group: 'مركز البصرة',
    items: [
      'الجزائر',
      'العشار',
      'الطويسة',
      'البراضعية',
      'الحكيمية',
      'دور الضباط',
      'بريهة',
      'الجمعيات',
      'الجنينة',
      'الجبيلة',
      'المشراق',
      'الأندلس',
      'حي المهندسين',
      'حي الخضراء',
      'حي الحسين',
      'الأمن الداخلي',
      'الفنجانية (المعقل)',
      'الأبلّة',
      'النجيبية',
    ],
  },
  {
    group: 'القبلة وأبو الخصيب والزبير',
    items: [
      'القبلة - حي بغداد',
      'الطوبة والنخيلة',
      'أبو الخصيب - كوت الحجاج',
      'أبو الخصيب - حمدان',
      'أبو الخصيب - مهيجران',
      'أبو الخصيب - نهر خوز',
      'أبو الخصيب - الفيروزية',
      'أبو الخصيب - السيمر',
      'الزبير - المربد القديم',
      'الزبير - المربد الجديد',
      'الزبير - الدريهمية',
      'أم قصر',
      'الفاو',
    ],
  },
  {
    group: 'المجمعات السكنية',
    items: [
      'مجمع الأمل السكني',
      'مجمع النرجس السكني',
      'مجمع السندباد السكني',
      'مجمع الجوهرة السكني',
      'مجمع الرفاه السكني',
      'مجمع ضفاف البصرة',
      'مجمع عين البصرة',
      'حي أو منطقة أخرى بالبصرة',
    ],
  },
];

const TRUTH_REPORTS = [
  {
    badge: 'تحقيق السندات',
    stat: 'فرق 45%',
    title: 'فخ الطابو الزراعي (سند 25) مقابل الطابو الصرف بالبصرة',
    desc: 'عشرات المشترين يدفعون سعر طابو صرف على عقار زراعي أو فيه تجاوز. افحص نوع السند والسعر الحقيقي لحيّك قبل ما تنطي دينار واحد كعربون.',
    cta: 'اطلب الفحص الأولي للسند والسعر',
    href: '/verify',
  },
  {
    badge: 'حقيقة عائد الإيجار',
    stat: '350$ ⬅️ 800$',
    title: 'كيف تضاعف شقة قديمة بالجزائر أو الطويسة إيجارها؟',
    desc: 'شقق قديمة تتأجر بـ 350$ بينما مهندسو الشركات النفطية يدفعون 750$–900$ للشقة المجددة. احسب تكلفة الترميم ورتّب الكشف الميداني مع فريقنا مجاناً.',
    cta: 'احسب تكلفة البناء والترميم',
    href: '/services',
  },
  {
    badge: 'حقيقة المجمعات',
    stat: '0% رسوم نشر',
    title: 'لا تفسخ عقد شقتك بالمجمع وتخسر 15% غرامة للشركة!',
    desc: 'بدل خسارة غرامة الفسخ، اعرض شقتك للتنازل أو المراوس على خريطة مجمعات البصرة مجاناً وبخصوصية تامة عبر فريقنا الميداني.',
    cta: 'تصفح فرص التنازل والمراوس',
    href: '/opportunities',
  },
];

const FREE_TOOLS = [
  {
    icon: '🗺️',
    title: 'خريطة أحياء ومجمعات البصرة',
    tag: '73+ حياً ومجمعاً',
    desc: 'أسعار حقيقية ومعلنة مباشرة على أحياء البصرة الصغيرة ومجمعاتها بدون كلمة السعر عالخاص.',
    href: '/explore',
  },
  {
    icon: '🧮',
    title: 'حاسبة البناء والترميم الفورية',
    tag: 'مجانية 100%',
    desc: 'احسب تكلفة الهيكل أو تسليم المفتاح أو الترميم والطاقة الشمسية بأسعار سوق البصرة الحقيقية.',
    href: '/services',
  },
  {
    icon: '🛡️',
    title: 'شبكة الثقة (فحص السند والسعر)',
    tag: 'فحص أولي مجاني',
    desc: 'ارفع تفاصيل السند والسعر لتعرف مؤشر الخطورة (Risk Score) قبل دفع العربون.',
    href: '/verify',
  },
  {
    icon: '📊',
    title: 'مؤشر أسعار البصرة 2026',
    tag: 'نتيجة بـ 30 ثانية',
    desc: 'اعرف النطاق السعري العادل لبيتك أو قطعتك حسب الحي ونوع السند ومتوسط السوق الفعلي.',
    href: '/ai-advisor',
  },
];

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

export default function HomePage() {
  const [listings, setListings] = useState<MarketListing[]>([]);
  const [loadingListings, setLoadingListings] = useState(true);

  // Instant Cost Calculator State
  const [serviceKey, setServiceKey] = useState<ServiceKey>('finishing');
  const [quantity, setQuantity] = useState<number>(SERVICE_CONFIGS.finishing.defaultQty);
  const [tier, setTier] = useState<QualityTier>('standard');
  const [district, setDistrict] = useState<string>('شط العرب - الأكوات الثالثة');

  useEffect(() => {
    let active = true;
    setLoadingListings(true);

    supabase
      .from('market_listings')
      .select(
        'id,title,listing_type,district,property_category,area_sqm,rooms,price,currency,price_period,image_url'
      )
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .limit(6)
      .then(({ data, error }) => {
        if (!active) return;
        if (!error && data) {
          setListings(data as MarketListing[]);
        }
        setLoadingListings(false);
      });

    return () => {
      active = false;
    };
  }, []);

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
      'السلام عليكم فريق عقار مَخْرَج — البصرة، استخدمت حاسبة التكلفة وأريد تسعيرة دقيقة وكشف موقعي مجاني:',
      `• نوع العمل: ${currentService.label}`,
      `• الحي الصغير / المنطقة: ${district}`,
      `• المساحة / الحجم: ${calcResult.safeQty} ${currentService.unitShort}`,
      `• المستوى المطلوب: ${TIER_LABELS[tier].title}`,
      `• التقدير الأولي بالحاسبة: ${formatIqdRangeValue(calcResult.minIqd)} – ${formatIqdRangeValue(calcResult.maxIqd)} د.ع`,
    ].join('\n');
    return `https://wa.me/${cleanWhatsApp}?text=${encodeURIComponent(msg)}`;
  }, [cleanWhatsApp, currentService, district, calcResult, tier]);

  const waSubdistrictRequestUrl = `https://wa.me/${cleanWhatsApp}?text=${encodeURIComponent(
    'السلام عليكم فريق عقار مخرج بالبصرة، أبحث عن عقار في حي صغير محدد أو مجمع سكني بالبصرة وأرجو من فريقكم الميداني توفير أفضل العروض المناسبة لميزانيتي.'
  )}`;

  const waOfficePartnerUrl = `https://wa.me/${cleanWhatsApp}?text=${encodeURIComponent(
    'السلام عليكم إدارة عقار مخرج بالبصرة، نحن مكتب عقار / إدارة مجمع سكني ونرغب بالانضمام والنشر على خريطة أحياء البصرة مجاناً 100% لمدة 3 أشهر.'
  )}`;

  const waDirectUrl = `https://wa.me/${cleanWhatsApp}?text=${encodeURIComponent(
    'السلام عليكم فريق عقار مخرج بالبصرة، أريد استشارة سريعة حول عقار أو خدمة بناء وترميم:'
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

      <HomeHeroWithMap />

      {/* 2) INSTANT BASRA COST CALCULATOR (CASE 6) */}
      <section
        id="calculator"
        className="scroll-mt-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 sm:-mt-8 relative z-10"
      >
        <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl overflow-hidden">
          <div className="bg-slate-900 text-white px-5 sm:px-8 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-2 text-amber-400 text-xs font-black mb-1">
                <span>🧮 حاسبة التكلفة الفورية — البصرة 2026</span>
                <span className="bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full">
                  مجانية 100%
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black">
                اعرف التكلفة التقريبية لبيتك قبل ما يسعّرلك أي مقاول!
              </h2>
            </div>
            <Link
              href="/services"
              className="text-xs sm:text-sm font-extrabold text-amber-300 hover:text-amber-200 underline shrink-0"
            >
              فتح صفحة حاسبة البناء والترميم الكاملة ←
            </Link>
          </div>

          <div className="p-5 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            {/* INPUT CONTROLS */}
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
                    3. الحي الصغير / المجمع بالبصرة:
                  </label>
                  <select
                    id="calc-district"
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2.5 text-sm font-bold text-slate-900 focus:outline-none focus:border-emerald-500"
                  >
                    {BASRA_DISTRICT_GROUPS.map((grp) => (
                      <optgroup key={grp.group} label={grp.group}>
                        {grp.items.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                  <p className="text-[11px] text-slate-500 mt-2">
                    يُحوَّل طلبك لمدير عملياتنا ومقاولنا المعتمد بالبصرة لترتيب الكشف الموقعي.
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

            {/* LIVE ESTIMATE RESULT BOX */}
            <div className="lg:col-span-5 bg-slate-950 text-white rounded-3xl p-5 sm:p-6 border border-emerald-500/35 shadow-xl space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-emerald-300 bg-emerald-500/15 px-3 py-1 rounded-full">
                  التكلفة التقديرية (نطاق ±15%)
                </span>
                <span className="text-xs text-slate-400 font-bold truncate">📍 {district}</span>
              </div>

              <div className="bg-white/5 border border-white/10 rounded-2xl p-4 text-center">
                <div className="text-xs text-slate-300 mb-1">
                  {currentService.label} • {calcResult.safeQty} {currentService.unitShort} (
                  {TIER_LABELS[tier].title})
                </div>
                <div className="text-2xl sm:text-3xl font-black text-amber-400 tracking-tight">
                  {formatIqdRangeValue(calcResult.minIqd)} – {formatIqdRangeValue(calcResult.maxIqd)}{' '}
                  د.ع
                </div>
                <div className="text-xs sm:text-sm font-bold text-emerald-300 mt-1.5">
                  ≈ ${calcResult.minUsd.toLocaleString('en-US')} – $
                  {calcResult.maxUsd.toLocaleString('en-US')} دولار أمريكي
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
                  💬 اطلب تسعيرة دقيقة وكشف موقعي بالواتساب (مجاناً)
                </a>
                <Link
                  href="/services"
                  className="block w-full text-center bg-white/10 hover:bg-white/20 border border-white/20 text-white font-extrabold py-3 px-4 rounded-2xl text-xs sm:text-sm transition"
                >
                  سجّل طلبك التفصيلي في صفحة البناء والمقاولات ←
                </Link>
              </div>

              <div className="border-t border-white/10 pt-3 grid grid-cols-3 gap-2 text-center text-[10px] sm:text-[11px] text-slate-300 font-bold">
                <div>1. تحسب التكلفة</div>
                <div>2. كشف ميداني مجاني</div>
                <div>3. تنفيذ مضمون بالبصرة</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3) FREE TOOLS + TWO CORE VALUE PILLARS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-7">
          <div>
            <span className="text-emerald-700 font-black text-xs uppercase tracking-wider bg-emerald-100 px-3 py-1 rounded-full">
              أدوات مجانية 100% لأهل البصرة
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-3">
              أدواتك الذكية قبل ما تنطي دينار واحد
            </h2>
          </div>
          <Link href="/explore" className="text-sm font-extrabold text-emerald-700 hover:underline">
            تصفح الـ 73 حياً ومجمعاً على الخريطة ←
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
                ابدأ الآن مجاناً ←
              </div>
            </Link>
          ))}
        </div>

        {/* FLAGSHIP GRID: SMALL SUBDISTRICT/COMPLEX SOURCING + FREE 3-MONTH LISTINGS */}
        <div className="mt-7 grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* PILLAR 1: CASE 2 & 3 — SUBDISTRICT & COMPLEX FIELD SOURCING */}
          <div className="bg-slate-950 text-white rounded-3xl overflow-hidden border border-emerald-500/35 shadow-2xl relative flex flex-col justify-between">
            <img
              src="/images/buyer-iraq.jpg"
              alt="طلب عقار في حي صغير أو مجمع سكني بالبصرة"
              loading="lazy"
              className="absolute inset-0 w-full h-full object-cover opacity-20"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/90 to-slate-950/75" />

            <div className="relative p-6 sm:p-8 flex-1 flex flex-col justify-between space-y-5">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-black bg-emerald-400 text-slate-950 px-3 py-1 rounded-full">
                    🎯 خدمة البحث الميداني بالبصرة
                  </span>
                  <span className="text-[11px] font-extrabold text-emerald-300 bg-emerald-500/15 border border-emerald-400/30 px-2.5 py-1 rounded-full">
                    أحياء صغيرة • مجمعات سكنية
                  </span>
                </div>
                <h3 className="text-xl sm:text-2xl font-black leading-snug">
                  ما لقيت طلبك عالخريطة؟ نجيبلك العروض من قلب الحي الصغير!
                </h3>
                <p className="text-slate-300 text-sm leading-relaxed">
                  حدد اسم الحي الصغير أو المقاطعة (مثل الأكوات الثانية والثالثة، حي الموظفين، كوت
                  الحجاج، دور الضباط، حي بغداد) أو المجمع السكني المطلوب، وفريقنا الميداني يتواصل
                  مباشرة مع مكاتب المنطقة ويوفرلك أنسب العروض الحقيقية لميزانيتك.
                </p>
                <div className="flex flex-wrap gap-2 text-[11px] font-bold text-slate-200">
                  <span className="bg-white/10 px-2.5 py-1 rounded-lg">📍 بحث دقيق بالحي الصغير</span>
                  <span className="bg-white/10 px-2.5 py-1 rounded-lg">🏗️ مجمعات كاش وأقساط</span>
                  <span className="bg-emerald-500/15 text-emerald-300 border border-emerald-400/30 px-2.5 py-1 rounded-lg">
                    ✓ متابعة مباشرة مع فريقنا بالبصرة
                  </span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <a
                  href={waSubdistrictRequestUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackMetaEvent('Lead', { source: 'home_pillar_subdistrict_search' })}
                  className="flex-1 text-center bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black py-3.5 px-4 rounded-2xl text-sm shadow-lg transition"
                >
                  💬 دز طلبك الآن لفريقنا بالبصرة ←
                </a>
                <Link
                  href="/explore"
                  className="text-center bg-white/10 hover:bg-white/20 border border-white/20 text-white font-extrabold py-3.5 px-4 rounded-2xl text-xs sm:text-sm transition"
                >
                  تصفح الخريطة
                </Link>
              </div>
            </div>
          </div>

          {/* PILLAR 2: FREE 3-MONTH LAUNCH FOR OWNERS, OFFICES & COMPLEXES */}
          <div className="bg-slate-950 text-white rounded-3xl overflow-hidden border border-amber-400/45 shadow-2xl relative flex flex-col justify-between">
            <img
              src="/images/vip-iraq.jpg"
              alt="النشر المجاني لمدة 3 أشهر للمكاتب والمجمعات والملاك في البصرة"
              loading="lazy"
              className="absolute inset-0 w-full h-full object-cover opacity-20"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/90 to-slate-950/75" />

            <div className="relative p-6 sm:p-8 flex-1 flex flex-col justify-between space-y-5">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-black bg-amber-400 text-slate-950 px-3 py-1 rounded-full">
                    🏢 للمكاتب والمجمعات والملاك المباشرين
                  </span>
                  <span className="text-[11px] font-extrabold text-amber-300 bg-amber-400/15 border border-amber-400/30 px-2.5 py-1 rounded-full">
                    0 دينار مقدم • بدون اشتراكات
                  </span>
                </div>
                <h3 className="text-xl sm:text-2xl font-black leading-snug">
                  انشر عقاراتك على خريطة أحياء البصرة مجاناً 100% لمدة 3 أشهر!
                </h3>
                <p className="text-slate-300 text-sm leading-relaxed">
                  ألغينا كل الاشتراكات والرسوم المقدمة. دزّلنا عروضك (صورة + الحي الصغير + السعر)
                  ونثبّتها فوراً على الخريطة، وفريقنا الميداني بالبصرة ينسّق وياك المشترين الجادين
                  فقط ويطابق طلبات السوق مباشرة.
                </p>
                <div className="flex flex-wrap gap-2 text-[11px] font-bold text-slate-200">
                  <span className="bg-white/10 px-2.5 py-1 rounded-lg">🗺️ ظهور دقيق بالحي الصغير</span>
                  <span className="bg-white/10 px-2.5 py-1 rounded-lg">🤝 مطابقة تلقائية مع المشترين</span>
                  <span className="bg-emerald-500/15 text-emerald-300 border border-emerald-400/30 px-2.5 py-1 rounded-lg">
                    💰 0 د.ع رسوم نشر لمدة 3 أشهر
                  </span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <a
                  href={waOfficePartnerUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackMetaEvent('Lead', { source: 'home_pillar_free_3m_partner' })}
                  className="flex-1 text-center bg-amber-400 hover:bg-amber-300 text-slate-950 font-black py-3.5 px-4 rounded-2xl text-sm shadow-lg transition"
                >
                  💬 أرسل عروضك وانشرها مجاناً ←
                </a>
                <Link
                  href="/add"
                  className="text-center bg-white/10 hover:bg-white/20 border border-white/20 text-white font-extrabold py-3.5 px-4 rounded-2xl text-xs sm:text-sm transition"
                >
                  إضافة عقار
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4) LIVE BASRA LISTINGS PREVIEW */}
      {(loadingListings || listings.length > 0) && (
        <section className="bg-white border-y border-slate-200 py-12 sm:py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
              <div>
                <span className="text-amber-700 font-black text-xs bg-amber-100 px-3 py-1 rounded-full">
                  🗺️ خريطة أحياء البصرة الحية
                </span>
                <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-3">
                  أحدث العقارات والإيجارات والأراضي بأسعار معلنة
                </h2>
              </div>
              <Link
                href="/explore"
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
                {listings.map((item) => (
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

      {/* 5) THREE VISUAL CARDS (BUYER / SELLER / OFFICES & COMPLEXES) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
          <span className="text-slate-700 font-black text-xs bg-slate-200 px-3 py-1 rounded-full">
            مسارات متكاملة لكل أطراف سوق البصرة
          </span>
          <h2 className="text-2xl sm:text-4xl font-black text-slate-900 mt-3">
            منظومة عملية تخدم المشتري والمالك والمكاتب بوضوح كامل
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-7">
          {/* BUYER CARD */}
          <div className="bg-white rounded-3xl overflow-hidden border border-slate-200 shadow-sm hover:shadow-xl transition flex flex-col">
            <div className="relative h-52 sm:h-56 overflow-hidden">
              <img
                src="/images/buyer-iraq.jpg"
                alt="خدمات المشتري والمستأجر في البصرة"
                loading="lazy"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent" />
              <div className="absolute bottom-4 right-4 left-4 text-white">
                <span className="text-xs font-black bg-emerald-500 text-slate-950 px-2.5 py-1 rounded-full">
                  للمشتري والمستأجر
                </span>
                <h3 className="text-xl font-black mt-2">اشتري وأجّر بالحي الصغير وبسعر معلن</h3>
              </div>
            </div>
            <div className="p-6 flex-1 flex flex-col justify-between">
              <ul className="space-y-2.5 text-sm text-slate-700 font-medium mb-6">
                <li>✓ <strong>خريطة الأحياء الصغيرة:</strong> تصفّح العقارات بأسعارها الحقيقية بدون «السعر عالخاص».</li>
                <li>✓ <strong>بحث ميداني مخصص:</strong> ما لقيت طلبك؟ فريقنا يجيبلك العروض من مكاتب الحي الصغير.</li>
                <li>✓ <strong>مجمعات البصرة السكنية:</strong> تنسيق مباشر لعروض الكاش والأقساط والإيجار.</li>
                <li>✓ <strong>فحص السند والسعر:</strong> تحقق مبدئي مجاني قبل دفع العربون عبر شبكة الثقة.</li>
              </ul>
              <Link
                href="/explore"
                className="block text-center bg-emerald-600 hover:bg-emerald-700 text-white font-black py-3.5 rounded-2xl text-sm transition"
              >
                افتح خريطة أحياء البصرة ←
              </Link>
            </div>
          </div>

          {/* SELLER CARD */}
          <div className="bg-white rounded-3xl overflow-hidden border border-slate-200 shadow-sm hover:shadow-xl transition flex flex-col">
            <div className="relative h-52 sm:h-56 overflow-hidden">
              <img
                src="/images/seller-iraq.jpg"
                alt="خدمات صاحب العقار والبائع في البصرة"
                loading="lazy"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent" />
              <div className="absolute bottom-4 right-4 left-4 text-white">
                <span className="text-xs font-black bg-amber-400 text-slate-950 px-2.5 py-1 rounded-full">
                  لصاحب العقار والبائع
                </span>
                <h3 className="text-xl font-black mt-2">اعرض وبيع وراوس مجاناً وبخصوصية</h3>
              </div>
            </div>
            <div className="p-6 flex-1 flex flex-col justify-between">
              <ul className="space-y-2.5 text-sm text-slate-700 font-medium mb-6">
                <li>✓ <strong>نشر مجاني 100% (3 أشهر):</strong> ثبّت بيتك أو قطعتك على الخريطة بدون أي رسوم مقدمة.</li>
                <li>✓ <strong>مطابقة تلقائية مع المشترين:</strong> نربط عقارك فوراً بطلبات الشراء المفتوحة بنفس الحي.</li>
                <li>✓ <strong>المراوس الذكي السري:</strong> بدّل شقتك أو بيتك بخصوصية وبدون كشف رقمك للفضوليين.</li>
                <li>✓ <strong>ترميم وتأهيل قبل البيع:</strong> احسب تكلفة الترميم لرفع قيمة عقارك وإيجاره.</li>
              </ul>
              <Link
                href="/add"
                className="block text-center bg-slate-900 hover:bg-slate-800 text-white font-black py-3.5 rounded-2xl text-sm transition"
              >
                اعرض عقارك مجاناً الآن ←
              </Link>
            </div>
          </div>

          {/* OFFICES & COMPLEXES CARD */}
          <div className="bg-slate-950 text-white rounded-3xl overflow-hidden border border-amber-500/40 shadow-xl flex flex-col">
            <div className="relative h-52 sm:h-56 overflow-hidden">
              <img
                src="/images/vip-iraq.jpg"
                alt="للمكاتب العقارية وإدارات المجمعات السكنية في البصرة"
                loading="lazy"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent" />
              <div className="absolute bottom-4 right-4 left-4">
                <span className="text-xs font-black bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 px-2.5 py-1 rounded-full">
                  نشر مجاني 3 أشهر
                </span>
                <h3 className="text-xl font-black mt-2">لمكاتب العقار وإدارات المجمعات</h3>
              </div>
            </div>
            <div className="p-6 flex-1 flex flex-col justify-between">
              <ul className="space-y-2.5 text-sm text-slate-200 font-medium mb-6">
                <li>★ <strong>0 دينار اشتراك مقدم:</strong> اعرض عقارات مكتبك على خريطة حيّك الصغير مجاناً 3 أشهر.</li>
                <li>★ <strong>شراكة وتقاسم صفقات:</strong> نوصل لك طلبات المشترين الجادين في منطقتك مباشرة عبر فريقنا.</li>
                <li>★ <strong>تثبيت المجمعات السكنية:</strong> عرض واضح لوحدات الكاش والأقساط بدون تشتيت.</li>
                <li>★ <strong>متابعة ميدانية منظمة:</strong> تحديث فوري للعروض المباعة لضمان مصداقية مكتبك.</li>
              </ul>
              <a
                href={waOfficePartnerUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackMetaEvent('Lead', { source: 'home_card_office_free_3m' })}
                className="block text-center bg-amber-400 hover:bg-amber-300 text-slate-950 font-black py-3.5 rounded-2xl text-sm transition"
              >
                انضم مجاناً عبر واتساب البصرة ←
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

      {/* 7) FREE 3-MONTH LAUNCH & DIRECT COORDINATION BANNER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="bg-gradient-to-l from-emerald-700 via-emerald-800 to-slate-950 rounded-3xl p-7 sm:p-12 text-white shadow-2xl flex flex-col lg:flex-row items-start lg:items-center justify-between gap-7">
          <div className="max-w-2xl">
            <span className="inline-block bg-amber-400 text-slate-950 font-black text-xs px-3 py-1 rounded-full mb-3">
              إطلاق خريطة أحياء البصرة — مجاناً 100% لمدة 3 أشهر
            </span>
            <h2 className="text-2xl sm:text-4xl font-black leading-tight">
              مجاني للمواطن.. ومجاني 3 أشهر للمكاتب والمجمعات بدون أي رسوم مقدمة
            </h2>
            <p className="text-emerald-100 mt-3 text-sm sm:text-base">
              سواء كنت تبحث عن بيت أو قطعة أرض بحي صغير، أو تريد حساب تكلفة البناء والترميم، أو
              عرض عقارك ومكتبك على الخريطة — فريقنا الميداني بالبصرة يتابع وياك خطوة بخطوة.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 shrink-0 w-full lg:w-auto">
            <Link
              href="/explore"
              className="w-full sm:w-auto text-center bg-amber-400 hover:bg-amber-300 text-slate-950 font-black px-7 py-4 rounded-2xl text-base shadow-lg transition"
            >
              افتح خريطة أحياء البصرة ←
            </Link>
            <a
              href={waDirectUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackMetaEvent('Contact', { source: 'bottom_banner_whatsapp' })}
              className="w-full sm:w-auto text-center bg-white/15 hover:bg-white/25 border border-white/30 text-white font-extrabold px-6 py-4 rounded-2xl text-base transition"
            >
              راسلنا واتساب مباشر
            </a>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-slate-950 text-slate-400 border-t border-slate-800 pt-12 pb-28 sm:pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
            <div className="md:col-span-2">
              <div className="flex items-center gap-3 mb-3">
                <div className="bg-white/95 px-2.5 py-1.5 rounded-xl inline-flex items-center">
                  <img
                    src="/brand-logo.png"
                    alt="شعار عقار مخرج"
                    loading="lazy"
                    className="h-9 w-auto object-contain"
                  />
                </div>
                <div className="text-white font-black text-xl">
                  عقار <span className="text-emerald-400">مخرج</span> — البصرة
                </div>
              </div>
              <p className="text-sm leading-relaxed max-w-md mb-3">
                خريطة أحياء ومجمعات البصرة بأسعار واضحة ومعلنة، وحاسبة تكلفة البناء والترميم
                الفورية مع متابعة ميدانية مباشرة داخل البصرة.
              </p>
              <p className="text-[11px] text-slate-500 leading-relaxed max-w-md">
                تنويه مهني: الأرقام الناتجة عن حاسبة التكلفة استرشادية وفق متوسطات سوق البصرة وتخضع
                للكشف الميداني وجدول الكميات.
              </p>
            </div>
            <div>
              <div className="text-white font-extrabold text-sm mb-3">الأدوات والمنصة</div>
              <ul className="space-y-2 text-sm">
                <li>
                  <Link href="/explore" className="hover:text-emerald-400 text-emerald-400 font-bold">
                    خريطة أحياء ومجمعات البصرة
                  </Link>
                </li>
                <li>
                  <a href="#calculator" className="hover:text-amber-300 text-amber-300 font-bold">
                    حاسبة البناء والترميم الفورية
                  </a>
                </li>
                <li>
                  <Link href="/services" className="hover:text-emerald-400">
                    بناء ومقاولات بالبصرة
                  </Link>
                </li>
                <li>
                  <Link href="/verify" className="hover:text-emerald-400">
                    شبكة الثقة (فحص السند)
                  </Link>
                </li>
                <li>
                  <Link href="/ai-advisor" className="hover:text-emerald-400">
                    مؤشر أسعار البصرة 2026
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <div className="text-white font-extrabold text-sm mb-3">مسارات السوق</div>
              <ul className="space-y-2 text-sm">
                <li>
                  <Link href="/add" className="hover:text-emerald-400 text-emerald-400 font-bold">
                    اعرض عقارك مجاناً (3 أشهر)
                  </Link>
                </li>
                <li>
                  <Link href="/opportunities" className="hover:text-emerald-400">
                    فرص التنازل والأقساط
                  </Link>
                </li>
                <li>
                  <Link href="/swap" className="hover:text-emerald-400">
                    المراوس الذكي السري
                  </Link>
                </li>
                <li>
                  <Link href="/group-buying" className="hover:text-emerald-400">
                    الشراء الجماعي للمجمعات
                  </Link>
                </li>
                <li>
                  <Link href="/b2b" className="hover:text-emerald-400">
                    للمكاتب والمجمعات السكنية
                  </Link>
                </li>
                <li>
                  <Link href="/privacy" className="hover:text-emerald-400">
                    الخصوصية
                  </Link>{' '}
                  •{' '}
                  <Link href="/terms" className="hover:text-emerald-400">
                    الشروط
                  </Link>
                </li>
              </ul>
            </div>
          </div>
          <div className="border-t border-slate-800 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <span>© 2026 عقار مخرج (Aqar Makhraj) — جميع الحقوق محفوظة.</span>
            <span>واتساب البصرة المباشر: +964 772 639 4755</span>
          </div>
        </div>
      </footer>

      {/* MOBILE FLOATING ACTION BAR */}
      <div className="sm:hidden fixed bottom-3 left-3 right-3 z-40 grid grid-cols-2 gap-2">
        <a
          href="#calculator"
          className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs py-3.5 px-3 rounded-2xl shadow-2xl border border-amber-300 flex items-center justify-center gap-1.5 active:scale-95 transition"
        >
          <span>🧮 احسب التكلفة</span>
        </a>
        <a
          href={waDirectUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackMetaEvent('Contact', { source: 'mobile_floating_whatsapp' })}
          aria-label="راسلنا واتساب مباشر مع عقار مخرج"
          className="bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs py-3.5 px-3 rounded-2xl shadow-2xl border border-emerald-400/40 flex items-center justify-center gap-1.5 active:scale-95 transition"
        >
          <span>💬 واتساب البصرة</span>
        </a>
      </div>
    </div>
  );
}