'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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

function buildSnaggingHref(item: MarketListing): string {
  const params = new URLSearchParams();
  params.set('listing_id', item.id);
  params.set('title', item.title);
  if (item.district) params.set('district', item.district);
  if (item.city) params.set('city', item.city);
  if (item.area_sqm) params.set('area', String(item.area_sqm));
  if (item.property_category) params.set('type', item.property_category);
  params.set('source', '/explore');
  return `/services/snagging?${params.toString()}#booking-form`;
}

function isLandListing(item: MarketListing): boolean {
  const hay = `${item.title || ''} ${item.property_category || ''}`;
  return /أرض|ارض|قطعة|قطعه|عرصة|عرصه|اراضي|أراضي/.test(hay);
}

function buildServicesHref(item: MarketListing): string {
  const params = new URLSearchParams();
  params.set('service', isLandListing(item) ? 'building' : 'finishing');
  if (item.district) params.set('district', item.district);
  if (item.area_sqm && Number(item.area_sqm) > 0) params.set('area', String(item.area_sqm));
  if (item.title) params.set('title', item.title);
  params.set('source', 'explore_map');
  return `/services?${params.toString()}`;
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
  exit: '⚡ تنازل وتخارج',
  swap: '🔄 مراوس',
};

const NON_BASRA_RE =
  /أربيل|اربيل|كوردستان|كردستان|العرصات|الجادرية|الجادريه|المنصور|الكرادة|الكراده|السيدية|سيديه|السليمانية|الموصل|النجف|كربلاء/;

function toComparableIqd(item: Pick<MarketListing, 'price' | 'currency'>) {
  const n = Number(item.price || 0);
  if (item.currency === 'USD') return n * 1500;
  return n < 10000 ? n * 1000000 : n;
}

function trackMetaEvent(eventName: string, params?: Record<string, string | number>) {
  if (typeof window === 'undefined') return;
  const fbq = (window as unknown as { fbq?: (...a: unknown[]) => void }).fbq;
  if (typeof fbq === 'function') fbq('track', eventName, params || {});
}

interface VerifiedPartner {
  id: string;
  company_name: string;
  specialty: string | null;
  district: string | null;
  phone_number: string;
  is_verified: boolean;
  partner_tier?: string | null;
  subscription_expires_at?: string | null;
  badge_label?: string | null;
}

const ADMIN_TAIL = ADMIN_WHATSAPP.replace(/\D/g, '').slice(-10);
const COMPOUND_RE =
  /مجمع|مدينة\s+.*السكن|الأندلس|الاندلس|شط العرب السكن|بوابة البصرة|أبراج|ابراج|عين البصرة|درة البصرة|السياب|برج البصرة|الأمل|الامل|الآمال|الامال|النرجس|الفرح|الرفاه|الجوهرة|نخيل البصرة/;

function normTail(p?: string | null) {
  return String(p || '').replace(/\D/g, '').slice(-10);
}

function toWaIntl(p?: string | null) {
  const d = String(p || '').replace(/\D/g, '');
  if (!d) return ADMIN_WHATSAPP;
  if (d.startsWith('964')) return d;
  if (d.startsWith('0')) return `964${d.slice(1)}`;
  return d.length === 10 ? `964${d}` : d;
}

function logMapClick(payload: {
  listing_id?: string | null;
  district: string;
  listing_type: string;
  click_type: string;
  partner_id?: string | null;
}) {
  try {
    void supabase
      .from('map_lead_clicks')
      .insert([
        {
          listing_id: payload.listing_id || null,
          district: payload.district || 'البصرة',
          listing_type: payload.listing_type || 'all',
          click_type: payload.click_type,
          partner_id: payload.partner_id || null,
        },
      ])
      .then(
        () => {},
        () => {}
      );
  } catch {
    // تجاهل أي خطأ عابر في التتبع حتى لا يتعطل التحويل للواتساب
  }
}

const FALLBACK_IMG =
  'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=800&q=80';

function getListingImages(item: Pick<MarketListing, 'image_url'> & { images?: unknown }): string[] {
  const raw = (item as { images?: unknown }).images;
  const list: string[] = [];
  if (Array.isArray(raw)) {
    for (const u of raw) {
      if (typeof u === 'string' && u.trim() && !list.includes(u.trim())) {
        list.push(u.trim());
      }
    }
  } else if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        for (const u of parsed) {
          if (typeof u === 'string' && u.trim() && !list.includes(u.trim())) {
            list.push(u.trim());
          }
        }
      }
    } catch {
      // تجاهل نص غير صالح
    }
  }
  if (item.image_url && item.image_url.trim() && !list.includes(item.image_url.trim())) {
    list.unshift(item.image_url.trim());
  }
  return list.length > 0 ? list : [FALLBACK_IMG];
}

function PropertyImageSlider({
  images,
  title,
  heightClass,
  badge,
}: {
  images: string[];
  title: string;
  heightClass: string;
  badge?: React.ReactNode;
}) {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    setIdx(0);
  }, [images]);

  const safeIdx = idx < images.length ? idx : 0;
  const currentSrc = images[safeIdx] || FALLBACK_IMG;
  const hasMultiple = images.length > 1;

  return (
    <div className={`relative w-full ${heightClass} bg-slate-200 overflow-hidden select-none`}>
      <img
        src={currentSrc}
        alt={`${title} - ${safeIdx + 1}`}
        className="w-full h-full object-cover"
      />
      {badge}
      {hasMultiple && (
        <>
          <button
            type="button"
            aria-label="الصورة السابقة"
            onClick={(e) => {
              e.stopPropagation();
              setIdx((prev) => (prev - 1 + images.length) % images.length);
            }}
            className="absolute right-2 top-1/2 -translate-y-1/2 bg-slate-900/75 hover:bg-slate-900 text-white w-7 h-7 rounded-full flex items-center justify-center text-sm font-black shadow z-10"
          >
            ›
          </button>
          <button
            type="button"
            aria-label="الصورة التالية"
            onClick={(e) => {
              e.stopPropagation();
              setIdx((prev) => (prev + 1) % images.length);
            }}
            className="absolute left-2 top-1/2 -translate-y-1/2 bg-slate-900/75 hover:bg-slate-900 text-white w-7 h-7 rounded-full flex items-center justify-center text-sm font-black shadow z-10"
          >
            ‹
          </button>
          <span className="absolute bottom-2 left-2 bg-slate-900/80 text-white text-[10px] font-extrabold px-2 py-0.5 rounded-md z-10">
            {safeIdx + 1} / {images.length}
          </span>
        </>
      )}
    </div>
  );
}

export default function ExploreMapPage() {
  const [listings, setListings] = useState<MarketListing[]>([]);
  const [partners, setPartners] = useState<VerifiedPartner[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState<'all' | 'sale' | 'compound' | 'rent' | 'exit'>('all');
  const [districtFilter, setDistrictFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'default' | 'price_asc' | 'price_desc'>('default');
  const [showGuide, setShowGuide] = useState(true);
  const [mobileView, setMobileView] = useState<'map' | 'list'>('list');
  const [selectedProp, setSelectedProp] = useState<MarketListing | null>(null);
  const [showUpgradeTrap, setShowUpgradeTrap] = useState(false);
  const trapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const fetchListings = async () => {
      setLoading(true);
      const { data } = await supabase
        .from('market_listings')
        .select('*')
        .eq('status', 'active')
        .order('is_vip', { ascending: false })
        .order('created_at', { ascending: false });

      const raw = (data as MarketListing[]) || [];
      const basraOnly = raw.filter((x) => !NON_BASRA_RE.test([x.title, x.district, x.city].join(' ')));
      setListings(basraOnly);

      const { data: pData } = await supabase
        .from('verified_partners')
        .select(
          'id,company_name,specialty,district,phone_number,is_verified,partner_tier,subscription_expires_at,badge_label'
        )
        .eq('is_verified', true);

      const nowMs = Date.now();
      const activePartners = ((pData as VerifiedPartner[]) || []).filter((p) => {
        const tierOk =
          ['office', 'developer', 'vip_office'].includes(String(p.partner_tier || '')) ||
          /عقار|مكتب|مطور|مجمع|استثمار/.test(String(p.specialty || ''));
        const expOk =
          !p.subscription_expires_at || new Date(p.subscription_expires_at).getTime() > nowMs;
        return tierOk && expOk;
      });
      setPartners(activePartners);

      if (typeof window !== 'undefined') {
        const sp = new URLSearchParams(window.location.search);
        const t = sp.get('type');
        if (t === 'sale' || t === 'compound' || t === 'rent' || t === 'exit') setFilterType(t);
        const dist = sp.get('district');
        if (dist) setDistrictFilter(dist);
        const lid = sp.get('listing');
        if (lid) {
          const found = basraOnly.find((x) => x.id === lid);
          if (found) {
            setSelectedProp(found);
            setMobileView('map');
          }
        }
      }
      setLoading(false);
    };
    fetchListings();

    return () => {
      if (trapTimerRef.current) clearTimeout(trapTimerRef.current);
    };
  }, []);

  const findPartnerForListing = useCallback(
    (item: MarketListing) => {
      const t = normTail(item.owner_phone);
      if (!t || t === ADMIN_TAIL) return null;
      return partners.find((p) => normTail(p.phone_number) === t) || null;
    },
    [partners]
  );

  const isCompoundItem = useCallback(
    (item: MarketListing) => {
      const mp = findPartnerForListing(item);
      if (mp?.partner_tier === 'developer') return true;
      return item.listing_type === 'exit' || COMPOUND_RE.test(`${item.title} ${item.district}`);
    },
    [findPartnerForListing]
  );

  const availableDistricts = useMemo(() => {
    return Array.from(new Set(listings.map((x) => x.district).filter(Boolean))).sort();
  }, [listings]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return listings.filter((item) => {
      if (filterType === 'compound') {
        if (!isCompoundItem(item)) return false;
      } else if (filterType !== 'all' && item.listing_type !== filterType) {
        return false;
      }
      if (districtFilter !== 'all' && item.district !== districtFilter) return false;
      if (q) {
        const hay = `${item.title} ${item.district} ${item.description || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [listings, filterType, districtFilter, searchQuery, isCompoundItem]);

  const verifiedPhones = useMemo(
    () => partners.map((p) => normTail(p.phone_number)).filter(Boolean),
    [partners]
  );

  const districtVerifiedOffices = useMemo(() => {
    const offices = partners.filter((p) => p.partner_tier !== 'developer');
    if (districtFilter === 'all') return offices.slice(0, 2);
    return offices
      .filter(
        (p) =>
          (p.district || '').includes(districtFilter) || districtFilter.includes(p.district || '')
      )
      .slice(0, 2);
  }, [partners, districtFilter]);

  const sortedFiltered = useMemo(() => {
    if (sortBy !== 'default') {
      return [...filtered].sort((a, b) =>
        sortBy === 'price_asc'
          ? toComparableIqd(a) - toComparableIqd(b)
          : toComparableIqd(b) - toComparableIqd(a)
      );
    }
    const rank = (x: MarketListing) =>
      (x.is_vip ? 1000 : 0) +
      (verifiedPhones.includes(normTail(x.owner_phone)) ? 500 : 0) +
      (isCompoundItem(x) ? 200 : 0) +
      (x.listing_type !== 'rent' ? 100 : 0);
    return [...filtered].sort(
      (a, b) => rank(b) - rank(a) || new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }, [filtered, sortBy, verifiedPhones, isCompoundItem]);

  const handleSelectProperty = useCallback((prop: MarketListing) => {
    if (trapTimerRef.current) clearTimeout(trapTimerRef.current);
    setSelectedProp(prop);
    setMobileView('map');
    setShowUpgradeTrap(false);
    if (
      prop.condition === 'old' ||
      prop.condition === 'skeleton' ||
      (prop.listing_type === 'rent' && prop.currency === 'USD' && prop.price <= 400)
    ) {
      trapTimerRef.current = setTimeout(() => setShowUpgradeTrap(true), 800);
    }
  }, []);

  const currentDistrictLabel = districtFilter !== 'all' ? districtFilter : 'أحياء البصرة';
  const remainingOfficeSeats = Math.max(0, 2 - districtVerifiedOffices.length);

  const vipDirectWaHref =
    'https://wa.me/' +
    ADMIN_WHATSAPP +
    '?text=' +
    encodeURIComponent(
      `السلام عليكم فريق عقار مَخْرَج، أنا مالك مباشر وأرغب بتثبيت عقاري بدبوس ذهبي VIP على خريطة البصرة (${
        districtFilter !== 'all' ? districtFilter : 'البصرة'
      }) بـ 25 ألف دينار لمدة 14 يوماً عبر سوبر كي.`
    );

  const b2bHeaderWaText =
    filterType === 'compound'
      ? 'السلام عليكم إدارة عقار مَخْرَج بالبصرة، نحن إدارة مبيعات مجمع سكني ونرغب بتثبيت دبوس مشروعنا على خريطة البصرة بنظام التجربة المجانية 7 أيام و0% عمولة بيع.'
      : `السلام عليكم إدارة عقار مَخْرَج بالبصرة، نحن مكتب عقار في (${currentDistrictLabel}) ونرغب بحجز مقعد المكتب المعتمد على خريطة البصرة بنظام التجربة المجانية 7 أيام و0% عمولة بيع.`;

  const selectedImages = useMemo(
    () => (selectedProp ? getListingImages(selectedProp) : [FALLBACK_IMG]),
    [selectedProp]
  );

  return (
    <main
      className="h-screen supports-[height:100svh]:h-[100svh] w-full bg-slate-50 flex flex-col overflow-hidden font-sans"
      dir="rtl"
    >
      <Navbar />

      {/* شريط الفلترة والبحث السريع */}
      <div className="bg-white border-b border-slate-200 px-3 sm:px-4 py-2.5 flex flex-col gap-2 shrink-0 z-20">
        <div className="flex items-center justify-between gap-2 overflow-x-auto pb-0.5">
          <div className="flex items-center gap-1.5 shrink-0">
            {[
              { id: 'all', label: `الكل (${listings.length})` },
              { id: 'sale', label: '🏠 بيع وأراضي' },
              { id: 'compound', label: '🏗️ مجمعات سكنية' },
              { id: 'rent', label: '🔑 إيجار' },
              { id: 'exit', label: '⚡ تنازل وتخارج' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setFilterType(tab.id as 'all' | 'sale' | 'compound' | 'rent' | 'exit');
                  setSelectedProp(null);
                }}
                className={`px-3 py-2 rounded-xl text-xs font-extrabold transition-colors whitespace-nowrap ${
                  filterType === tab.id
                    ? 'bg-slate-900 text-white shadow'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <a
            href={`https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent(b2bHeaderWaText)}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              trackMetaEvent('Lead', { source: 'explore_b2b_office_cta' });
              logMapClick({
                district: districtFilter === 'all' ? 'البصرة' : districtFilter,
                listing_type: filterType === 'compound' ? 'developer' : 'b2b',
                click_type: 'b2b_slot_cta',
              });
            }}
            className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-extrabold bg-amber-100 text-amber-950 border border-amber-300 px-3 py-2 rounded-xl hover:bg-amber-200 transition-colors whitespace-nowrap shrink-0"
          >
            {filterType === 'compound'
              ? '🏗️ لإدارات المجمعات: ثبّت مشروعك'
              : '🏢 لمكاتب العقار والمجمعات: احجز منطقتك'}
          </a>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:items-center gap-2">
          <select
            value={districtFilter}
            onChange={(e) => {
              setDistrictFilter(e.target.value);
              setSelectedProp(null);
            }}
            className="p-2 rounded-xl bg-slate-50 border border-slate-200 font-bold text-sm sm:text-xs text-slate-800 outline-none focus:border-emerald-600 sm:w-48"
          >
            <option value="all">📍 كل مناطق البصرة</option>
            {availableDistricts.map((dist) => (
              <option key={dist} value={dist}>
                {dist}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث بالمنطقة أو نوع العقار..."
            className="p-2 rounded-xl bg-slate-50 border border-slate-200 font-semibold text-sm sm:text-xs text-slate-800 outline-none focus:border-emerald-600 sm:flex-1 sm:max-w-xs"
          />

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'default' | 'price_asc' | 'price_desc')}
            className="col-span-2 sm:col-span-1 p-2 rounded-xl bg-slate-50 border border-slate-200 font-bold text-xs text-slate-800 outline-none focus:border-emerald-600 sm:w-40"
          >
            <option value="default">✨ الأحدث والمميز</option>
            <option value="price_asc">⬇️ الأرخص أولاً</option>
            <option value="price_desc">⬆️ الأعلى سعراً</option>
          </select>

          <div className="hidden md:flex items-center gap-3 text-[11px] font-bold text-slate-500 mr-auto">
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-sky-600 inline-block" /> بيع وأراضي
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-violet-600 inline-block" /> مجمعات
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block" /> إيجار
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" /> VIP مميز
            </span>
          </div>
        </div>
      </div>

      {/* منطقة العمل */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden relative">
        {/* القائمة الجانبية */}
        <div
          className={`${
            mobileView === 'list' ? 'flex' : 'hidden'
          } md:flex flex-col w-full md:w-[390px] lg:w-[430px] bg-white h-full overflow-y-auto border-l border-slate-200 shrink-0 z-10 pb-20 md:pb-4`}
        >
          <div className="p-3.5 sticky top-0 bg-white z-10 border-b border-slate-100 flex items-center justify-between gap-2">
            <div>
              <h1 className="text-base sm:text-lg font-black text-slate-900">
                خريطة كل شبر بالبصرة — لا للسعر عالخاص
              </h1>
              <p className="text-xs text-slate-500 font-semibold mt-0.5">
                {loading
                  ? 'جاري تحميل العروض...'
                  : `${filtered.length} عقار متاح الآن بأسعار واضحة ومعلنة`}
              </p>
            </div>
            <a
              href={vipDirectWaHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                logMapClick({
                  district: districtFilter === 'all' ? 'البصرة' : districtFilter,
                  listing_type: 'vip',
                  click_type: 'vip_owner_cta',
                })
              }
              className="sm:hidden text-[11px] font-black bg-amber-100 text-amber-900 border border-amber-300 px-2.5 py-1.5 rounded-lg shrink-0"
            >
              ★ أضف عقارك VIP
            </a>
          </div>

          {showGuide && (
            <div className="mx-3 mt-3 p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs relative">
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="absolute top-2 left-2 text-slate-400 hover:text-slate-700 font-bold"
              >
                ✕
              </button>
              <div className="font-black text-emerald-900 mb-1">
                🧭 شلون تستخدم خريطة البصرة بـ 3 خطوات؟
              </div>
              <div className="text-[11px] text-slate-700 space-y-0.5 font-semibold">
                <div>1️⃣ اختر منطقتك (التنومة، القبلة، الجزائر، أبو الخصيب...) وحدد بيع لو مجمعات.</div>
                <div>2️⃣ اضغط على أي دبوس لتشوف السعر المعلن وتفاصيل العقار.</div>
                <div>3️⃣ تواصل مباشرة مع المكتب أو المالك، واطلب فحصاً هندسياً قبل العربون.</div>
              </div>
            </div>
          )}

          {/* طبقة الشركاء المعتمدين (حتى مقعدين للحي) + إظهار المقعد الشاغر تلقائياً */}
          <div className="mx-3 mt-2.5 space-y-2">
            {districtVerifiedOffices.map((partner) => (
              <div
                key={partner.id}
                className="p-3 rounded-2xl bg-slate-900 text-white border border-amber-400/50 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-[10px] font-black text-amber-300">
                    ✓ {partner.badge_label || 'مكتب معتمد'}{' '}
                    {districtFilter !== 'all' ? `— ${districtFilter}` : `— ${partner.district || 'البصرة'}`}
                  </div>
                  <div className="text-xs font-black truncate mt-0.5">{partner.company_name}</div>
                </div>
                <a
                  href={`https://wa.me/${toWaIntl(partner.phone_number)}?text=${encodeURIComponent(
                    `السلام عليكم ${partner.company_name}، وصلتكم عبر مقعدكم المعتمد على خريطة عقار مَخْرَج بالبصرة وأبحث عن عقار في ${
                      districtFilter !== 'all' ? districtFilter : partner.district || 'البصرة'
                    }.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    trackMetaEvent('Contact', {
                      source: 'district_premier_partner',
                      district: districtFilter,
                    });
                    logMapClick({
                      district: districtFilter === 'all' ? partner.district || 'البصرة' : districtFilter,
                      listing_type: filterType,
                      click_type: 'district_partner_direct',
                      partner_id: partner.id,
                    });
                  }}
                  className="shrink-0 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-[11px] px-3 py-2 rounded-xl"
                >
                  تواصل مباشر
                </a>
              </div>
            ))}

            {remainingOfficeSeats > 0 && (
              <div className="p-3 rounded-2xl bg-gradient-to-l from-amber-50 to-white border border-amber-300 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] font-black text-amber-950">
                    {remainingOfficeSeats === 1
                      ? `🏢 بقي مقعد معتمد واحد فقط في (${currentDistrictLabel})`
                      : `🏢 مقعدا المكتب المعتمد (${currentDistrictLabel}) شاغران`}
                  </div>
                  <div className="text-[10px] font-bold text-slate-600 mt-0.5">
                    حد أقصى مكتبين للحي • تجربة مجانية 7 أيام بـ 0% عمولة بيع
                  </div>
                </div>
                <a
                  href={`https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent(
                    `السلام عليكم إدارة عقار مَخْرَج، نحن مكتب عقار في (${currentDistrictLabel}) ونرغب بحجز مقعد المكتب المعتمد بنظام التجربة المجانية 7 أيام.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    trackMetaEvent('Lead', {
                      source: 'b2b_district_slot',
                      district: districtFilter,
                    });
                    logMapClick({
                      district: districtFilter === 'all' ? 'البصرة' : districtFilter,
                      listing_type: 'b2b',
                      click_type: 'b2b_slot_cta',
                    });
                  }}
                  className="shrink-0 bg-slate-900 hover:bg-amber-500 hover:text-slate-950 text-white font-black text-[11px] px-3 py-2 rounded-xl transition-colors"
                >
                  احجزه الآن
                </a>
              </div>
            )}
          </div>

          <div className="p-3 space-y-2.5">
            {!loading && filtered.length === 0 && (
              <div className="text-center py-10 px-4">
                <p className="text-slate-500 font-bold text-sm mb-4">
                  لا توجد عروض مطابقة لهذا البحث حالياً.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setFilterType('all');
                    setDistrictFilter('all');
                    setSearchQuery('');
                  }}
                  className="bg-slate-900 text-white px-5 py-2.5 rounded-xl font-bold text-xs"
                >
                  عرض كل عقارات البصرة
                </button>
              </div>
            )}

            {sortedFiltered.map((prop) => {
              const cardPartner = findPartnerForListing(prop);
              const isCompound = isCompoundItem(prop);
              const isDevPartner = cardPartner?.partner_tier === 'developer';
              const cardImgs = getListingImages(prop);
              return (
                <div
                  key={prop.id}
                  onClick={() => handleSelectProperty(prop)}
                  className={`flex gap-3 p-3 rounded-2xl cursor-pointer transition-colors border-2 ${
                    selectedProp?.id === prop.id
                      ? 'border-emerald-600 bg-emerald-50/70'
                      : prop.is_vip
                      ? 'border-amber-300 bg-amber-50/40 hover:bg-amber-50/70'
                      : cardPartner
                      ? 'border-emerald-200 bg-emerald-50/20 hover:bg-emerald-50/40'
                      : 'border-slate-100 hover:bg-slate-50'
                  }`}
                >
                  <div className="relative w-24 h-24 shrink-0 rounded-xl overflow-hidden bg-slate-200">
                    <img
                      src={cardImgs[0] || FALLBACK_IMG}
                      alt={prop.title}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                    {cardImgs.length > 1 && (
                      <span className="absolute bottom-1 left-1 bg-slate-900/80 text-white text-[9px] font-extrabold px-1.5 py-0.5 rounded">
                        {cardImgs.length} صور
                      </span>
                    )}
                    {prop.is_vip ? (
                      <span className="absolute top-1 right-1 bg-amber-500 text-white text-[10px] font-black px-1.5 py-0.5 rounded-md">
                        ★ VIP
                      </span>
                    ) : isDevPartner ? (
                      <span className="absolute top-1 right-1 bg-violet-700 text-white text-[10px] font-black px-1.5 py-0.5 rounded-md">
                        ✓ مجمع
                      </span>
                    ) : cardPartner ? (
                      <span className="absolute top-1 right-1 bg-emerald-600 text-white text-[10px] font-black px-1.5 py-0.5 rounded-md">
                        ✓ موثّق
                      </span>
                    ) : isCompound ? (
                      <span className="absolute top-1 right-1 bg-violet-600 text-white text-[10px] font-black px-1.5 py-0.5 rounded-md">
                        مجمع
                      </span>
                    ) : null}
                  </div>

                  <div className="flex flex-col justify-between flex-1 min-w-0">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span
                          className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md ${
                            isCompound
                              ? 'bg-violet-50 text-violet-800'
                              : prop.listing_type === 'sale'
                              ? 'bg-sky-50 text-sky-800'
                              : 'bg-emerald-50 text-emerald-800'
                          }`}
                        >
                          {isCompound
                            ? '🏗️ مجمع سكني'
                            : TYPE_LABELS[prop.listing_type] || prop.listing_type}
                        </span>
                        <span className="text-[11px] text-slate-500 font-bold truncate">
                          📍 {prop.district}
                        </span>
                      </div>
                      <h2 className="font-extrabold text-slate-900 text-sm line-clamp-2 leading-snug">
                        {prop.title}
                      </h2>
                      <p className="text-[11px] text-slate-500 font-semibold mt-0.5">
                        {prop.area_sqm ? `${prop.area_sqm}م²` : ''}
                        {prop.rooms ? ` • ${prop.rooms} غرف` : ''}
                      </p>
                    </div>

                    <div className="text-base font-black text-emerald-700 mt-1">
                      {formatListingPrice(prop)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* الخريطة الحقيقية + بطاقة تفاصيل العقار */}
        <div
          className={`${
            mobileView === 'map' ? 'block' : 'hidden'
          } md:block flex-1 relative h-full w-full`}
        >
          <BasraLeafletMap
            listings={sortedFiltered}
            selectedId={selectedProp?.id || null}
            onSelect={handleSelectProperty}
            verifiedPhones={verifiedPhones}
          />

          {selectedProp && (
            <div className="absolute bottom-16 md:bottom-4 left-1/2 -translate-x-1/2 md:translate-x-0 md:left-5 w-[94%] md:w-[390px] bg-white rounded-3xl shadow-2xl overflow-hidden z-[500] border border-slate-200 max-h-[80%] overflow-y-auto">
              <button
                type="button"
                onClick={() => setSelectedProp(null)}
                className="absolute top-2.5 left-2.5 bg-slate-900/80 text-white w-8 h-8 rounded-full flex items-center justify-center hover:bg-slate-900 z-20 font-bold"
              >
                ✕
              </button>

              <PropertyImageSlider
                images={selectedImages}
                title={selectedProp.title}
                heightClass="h-28 sm:h-40"
                badge={
                  selectedProp.is_vip ? (
                    <span className="absolute top-2.5 right-2.5 bg-amber-500 text-white text-xs font-black px-3 py-1 rounded-full shadow z-10">
                      ★ مالك مباشر VIP
                    </span>
                  ) : null
                }
              />

              <div className="p-3.5 sm:p-5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-500">
                    📍 البصرة — {selectedProp.district}
                  </span>
                  <span className="bg-emerald-600 text-white px-2.5 py-1 rounded-xl font-black text-xs sm:text-sm">
                    {formatListingPrice(selectedProp)}
                  </span>
                </div>

                <h3 className="text-sm sm:text-lg font-black text-slate-900 leading-snug line-clamp-2">
                  {selectedProp.title}
                </h3>
                {selectedProp.description && (
                  <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                    {selectedProp.description}
                  </p>
                )}

                {(() => {
                  const mp = findPartnerForListing(selectedProp);
                  const ownerTail = normTail(selectedProp.owner_phone);
                  const isDevPartner = mp?.partner_tier === 'developer';
                  const isOfficePartner = Boolean(mp && !isDevPartner);
                  const isDirectVipOwner = Boolean(!mp && selectedProp.is_vip && ownerTail && ownerTail !== ADMIN_TAIL);
                  const isDirect = Boolean(isDevPartner || isOfficePartner || isDirectVipOwner);

                  const targetWa = isDirect
                    ? toWaIntl(mp?.phone_number || selectedProp.owner_phone)
                    : ADMIN_WHATSAPP;

                  const badgeText = isDevPartner
                    ? `✓ مجمع سكني معتمد — ${mp?.company_name}`
                    : isOfficePartner
                    ? `✓ مكتب معتمد — ${mp?.company_name}`
                    : isDirectVipOwner
                    ? '★ مالك مباشر VIP — بدون دلالية'
                    : isCompoundItem(selectedProp)
                    ? '🏗️ عرض مجمع سكني بالبصرة'
                    : '📍 عرض عقاري بالبصرة — تحقق فوري';

                  const waText = isDevPartner
                    ? `السلام عليكم إدارة مبيعات ${mp?.company_name}، مهتم بهذا العرض (${selectedProp.title}) في البصرة - ${selectedProp.district} بسعر ${formatListingPrice(selectedProp)} على خريطة عقار مَخْرَج وأرغب بتفاصيل الكاش والأقساط.`
                    : isOfficePartner
                    ? `السلام عليكم ${mp?.company_name}، مهتم بعرضكم المعتمد (${selectedProp.title}) في البصرة - ${selectedProp.district} بسعر ${formatListingPrice(selectedProp)} على خريطة عقار مَخْرَج وأرغب بالتفاصيل والمعاينة.`
                    : isDirectVipOwner
                    ? `السلام عليكم أخوي، مهتم بإعلانك الذهبي VIP المباشر (${selectedProp.title}) في البصرة - ${selectedProp.district} بسعر ${formatListingPrice(selectedProp)} على خريطة عقار مَخْرَج وأرغب بالتواصل والمعاينة.`
                    : `السلام عليكم فريق عقار مَخْرَج، مهتم بهذا العرض على خريطة البصرة (${selectedProp.title}) في ${selectedProp.district} بسعر ${formatListingPrice(selectedProp)} [#${selectedProp.id.slice(0, 6)}]. أريد التأكد من توفره أو استلام أقرب العروض المتوفرة حالياً في ${selectedProp.district}.`;

                  const ctaText = isDevPartner
                    ? `💬 تواصل مباشر مع مبيعات المجمع (${selectedProp.district})`
                    : isOfficePartner
                    ? `💬 تواصل مباشر مع المكتب المعتمد (${selectedProp.district})`
                    : isDirectVipOwner
                    ? `💬 تواصل مباشر مع المالك VIP (${selectedProp.district})`
                    : `💬 استفسار وتأكيد توفر العرض في ${selectedProp.district}`;

                  return (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-[10px] font-black px-2.5 py-1 rounded-full ${
                            isDevPartner
                              ? 'bg-violet-100 text-violet-900'
                              : isOfficePartner
                              ? 'bg-emerald-100 text-emerald-900'
                              : isDirectVipOwner
                              ? 'bg-amber-100 text-amber-950'
                              : isCompoundItem(selectedProp)
                              ? 'bg-violet-100 text-violet-900'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {badgeText}
                        </span>
                        <a
                          href={vipDirectWaHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() =>
                            logMapClick({
                              listing_id: selectedProp.id,
                              district: selectedProp.district,
                              listing_type: 'vip',
                              click_type: 'vip_owner_cta',
                            })
                          }
                          className="text-[10px] font-black text-amber-700 hover:underline"
                        >
                          ★ ثبّت عقارك VIP (25 ألف)
                        </a>
                      </div>

                      <a
                        href={`https://wa.me/${targetWa}?text=${encodeURIComponent(waText)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => {
                          trackMetaEvent('Lead', {
                            content_name: selectedProp.title,
                            district: selectedProp.district,
                            source: isDirect ? 'explore_verified_direct' : 'explore_map_inquiry',
                          });
                          logMapClick({
                            listing_id: selectedProp.id,
                            district: selectedProp.district,
                            listing_type: selectedProp.listing_type,
                            click_type: isDevPartner
                              ? 'developer_direct'
                              : isOfficePartner
                              ? 'verified_direct'
                              : isDirectVipOwner
                              ? 'vip_owner_direct'
                              : 'buyer_inquiry',
                            partner_id: mp?.id || null,
                          });
                        }}
                        className={`block w-full text-white text-center font-extrabold py-3 rounded-xl text-xs sm:text-sm transition-colors ${
                          isDevPartner
                            ? 'bg-violet-700 hover:bg-violet-800'
                            : isOfficePartner
                            ? 'bg-emerald-600 hover:bg-emerald-700'
                            : isDirectVipOwner
                            ? 'bg-amber-600 hover:bg-amber-700'
                            : 'bg-slate-900 hover:bg-emerald-600'
                        }`}
                      >
                        {ctaText}
                      </a>
                    </div>
                  );
                })()}

                {selectedProp.listing_type !== 'rent' && (
                  <Link
                    href={buildServicesHref(selectedProp)}
                    onClick={() => {
                      trackMetaEvent('InitiateCheckout', {
                        content_name: selectedProp.title,
                        district: selectedProp.district,
                        source: 'explore_to_services',
                      });
                      logMapClick({
                        listing_id: selectedProp.id,
                        district: selectedProp.district,
                        listing_type: 'service',
                        click_type: 'services_cta',
                      });
                    }}
                    className="block w-full text-center bg-emerald-50 hover:bg-emerald-100 text-emerald-950 border-2 border-emerald-300 font-black py-2.5 px-3 rounded-xl text-xs transition-colors leading-relaxed"
                  >
                    {isLandListing(selectedProp)
                      ? `🏗️ اطلب تسعيراً رسمياً لبناء هذه الأرض في ${selectedProp.district} ←`
                      : `🛠️ اطلب تسعيراً رسمياً لترميم أو تشطيب هذا العقار في ${selectedProp.district} ←`}
                  </Link>
                )}

                {selectedProp.listing_type !== 'rent' ? (
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      href={buildSnaggingHref(selectedProp)}
                      onClick={() =>
                        logMapClick({
                          listing_id: selectedProp.id,
                          district: selectedProp.district,
                          listing_type: 'snagging',
                          click_type: 'snagging_click',
                        })
                      }
                      className="block text-center bg-amber-50 hover:bg-amber-100 text-amber-950 border border-amber-300 font-extrabold py-2 px-2 rounded-xl text-[11px] transition-colors"
                    >
                      📐 فحص هندسي قبل العربون
                    </Link>
                    <Link
                      href="/verify"
                      className="block text-center bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-200 font-extrabold py-2 px-2 rounded-xl text-[11px] transition-colors"
                    >
                      🛡️ فحص الطابو والسند
                    </Link>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      href={buildSnaggingHref(selectedProp)}
                      onClick={() =>
                        logMapClick({
                          listing_id: selectedProp.id,
                          district: selectedProp.district,
                          listing_type: 'snagging',
                          click_type: 'snagging_click',
                        })
                      }
                      className="block text-center bg-amber-50 hover:bg-amber-100 text-amber-950 border border-amber-300 font-extrabold py-2 px-2 rounded-xl text-[11px] transition-colors"
                    >
                      📐 فحص قبل الاستلام
                    </Link>
                    <a
                      href={`https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent(
                        `السلام عليكم فريق عقار مَخْرَج (مخرج لوجستيك)، أرغب بطلب خدمة نقل أثاث وعفش في البصرة (منطقة ${selectedProp.district}).`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() =>
                        logMapClick({
                          listing_id: selectedProp.id,
                          district: selectedProp.district,
                          listing_type: 'logistics',
                          click_type: 'logistics_click',
                        })
                      }
                      className="block text-center bg-emerald-50 hover:bg-emerald-100 text-emerald-950 border border-emerald-300 font-extrabold py-2 px-2 rounded-xl text-[11px] transition-colors"
                    >
                      🚚 طلب نقل أثاث وعفش
                    </a>
                  </div>
                )}

                {showUpgradeTrap && (
                  <div className="bg-amber-50 border border-amber-200 p-2.5 rounded-2xl flex items-center justify-between gap-2">
                    <p className="text-[11px] text-amber-950 font-bold leading-snug">
                      💡 تملك عقاراً في {selectedProp.district}؟ الترميم يضاعف قيمته وسعره.
                    </p>
                    <Link
                      href={buildServicesHref(selectedProp)}
                      className="shrink-0 bg-amber-500 hover:bg-amber-600 text-slate-950 text-[11px] font-black px-2.5 py-1.5 rounded-lg"
                    >
                      اطلب تسعيراً
                    </Link>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* زر التبديل العائم للموبايل فقط */}
        <div className="md:hidden fixed bottom-4 left-1/2 -translate-x-1/2 z-[600]">
          <button
            type="button"
            onClick={() => {
              setSelectedProp(null);
              setMobileView((v) => (v === 'map' ? 'list' : 'map'));
            }}
            className="bg-slate-900 text-white shadow-2xl border border-slate-700 px-5 py-3 rounded-full text-xs font-black flex items-center gap-2 active:scale-95 transition-transform"
          >
            {mobileView === 'map' ? `📋 عرض القائمة (${filtered.length})` : '🗺️ العودة للخريطة'}
          </button>
        </div>
      </div>
    </main>
  );
}