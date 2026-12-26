'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import Navbar from '../../components/Navbar';
import { supabase } from '../../lib/supabase';
import { ADMIN_WHATSAPP } from '../../lib/basraData';
import type { MarketListing } from '../../components/BasraLeafletMap';

function normalizeAr(s: string): string {
  return String(s || '')
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[إأآا]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim();
}

function formatListingPrice(item: Pick<MarketListing, 'price' | 'currency' | 'price_period'>) {
  if (item.currency === 'USD') {
    const suffix = item.price_period === 'monthly' ? ' / شهر' : '';
    return `$${Number(item.price).toLocaleString()}${suffix}`;
  }
  const num = Number(item.price);
  const label = num < 10000 ? `${num.toLocaleString()} مليون د.ع` : `${num.toLocaleString()} د.ع`;
  return item.price_period === 'monthly' ? `${label} / شهر` : label;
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
      جاري تحميل خريطة أحياء ومجمعات البصرة...
    </div>
  ),
});

const TYPE_LABELS: Record<string, string> = {
  rent: '🔑 للإيجار',
  sale: '🏠 للبيع',
  exit: '⚡ تنازل وتخارج',
  swap: '🔄 مراوس',
};

// استبعاد المحافظات الأخرى فقط عند عرض البصرة (بدون استبعاد حي بغداد)
const NON_BASRA_RE =
  /أربيل|اربيل|كوردستان|كردستان|العرصات|الجادرية|الجادريه|المنصور|الكرادة|الكراده|السيدية|سيديه|السليمانية|الموصل|النجف|كربلاء/;

const KEY_BASRA_COMPLEXES = [
  'مجمع الأمل السكني',
  'مجمع النرجس السكني',
  'مجمع السندباد السكني',
  'مجمع الجوهرة السكني',
  'مجمع الرفاه السكني',
  'مجمع الفرح السكني',
  'مجمع شط العرب السكني',
  'مجمع ضفاف البصرة',
  'مجمع عين البصرة',
  'مجمع أفق البصرة',
  'مجمع الفردوس السكني',
  'مجمع بوابة البصرة',
  'مجمع النخيل السكني',
];

const KEY_BASRA_SUBDISTRICTS = [
  'القبلة - حي بغداد',
  'شط العرب - الأكوات الثالثة',
  'شط العرب - الأكوات الثانية',
  'شط العرب - الأكوات الأولى',
  'شط العرب - حي الموظفين',
  'شط العرب - الفيحاء',
  'شط العرب - باب الهوى',
  'شط العرب - الصالحية',
  'شط العرب - العجيراوية الشمالية',
  'شط العرب - مقاطعة الأساتذة',
  'شط العرب - حي النور',
  'التنومة',
  'الجزائر',
  'الطويسة',
  'الحكيمية',
  'دور الضباط',
  'بريهة',
  'الجمعيات',
  'البراضعية',
  'الجبيلة',
  'الجنينة',
  'المشراق',
  'التحسينية',
  'العباسية',
  'الأندلس',
  'الطوبة والنخيلة',
  'حي المهندسين',
  'حي الخضراء',
  'حي الحسين',
  'حي الجامعة',
  'أبو الخصيب - كوت الحجاج',
  'أبو الخصيب - حمدان',
  'أبو الخصيب - مهيجران',
  'أبو الخصيب - نهر خوز',
  'أبو الخصيب - الفيروزية',
  'أبو الخصيب - السيمر',
  'الزبير - المربد القديم',
  'الزبير - المربد الجديد',
  'الزبير - الدريهمية',
  'الفنجانية (المعقل)',
  'الأبلّة',
  'النجيبية',
];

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

interface GeoLocationRow {
  slug: string;
  governorate: string;
  district: string | null;
  name_ar: string;
  loc_type: 'governorate' | 'subdistrict' | 'complex';
  lat: number;
  lng: number;
  ops_status: 'active' | 'waitlist' | 'hidden';
}

const ADMIN_TAIL = ADMIN_WHATSAPP.replace(/\D/g, '').slice(-10);
const COMPOUND_RE =
  /مجمع|مدينة\s+.*السكن|الأندلس|الاندلس|شط العرب السكن|بوابة البصرة|أبراج|ابراج|عين البصرة|درة البصرة|السياب|برج البصرة|الأمل|الامل|الآمال|الامال|النرجس|الفرح|الرفاه|الجوهرة|الجوهره|السندباد|ضفاف البصرة|أفق البصرة|افق البصرة|الفردوس|نخيل البصرة|بسماية|بسمايه|بوابة العراق|إمباير|دريم سيتي/;
const PROXIMITY_STRIP_RE =
  /(?:مقابل|قرب|بالقرب\s+من|بجانب|خلف|يم|قريب\s+من|قريب\s+على)\s+(?:مجمع\s+|مدينة\s+)?\S+(?:\s+\S+)?/g;

function normTail(p?: string | null) {
  return String(p || '').replace(/\D/g, '').slice(-10);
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
    // تجاهل أي خطأ عابر في التتبع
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
  const [allListings, setAllListings] = useState<MarketListing[]>([]);
  const [partners, setPartners] = useState<VerifiedPartner[]>([]);
  const [geoRows, setGeoRows] = useState<GeoLocationRow[]>([]);
  const [selectedGov, setSelectedGov] = useState('البصرة');
  const [waitlistModalGov, setWaitlistModalGov] = useState<string | null>(null);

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
    const fetchAll = async () => {
      setLoading(true);
      const [listRes, partRes, geoRes] = await Promise.all([
        supabase
          .from('market_listings')
          .select('*')
          .eq('status', 'active')
          .order('is_vip', { ascending: false })
          .order('created_at', { ascending: false }),
        supabase
          .from('verified_partners')
          .select(
            'id,company_name,specialty,district,phone_number,is_verified,partner_tier,subscription_expires_at,badge_label'
          )
          .eq('is_verified', true),
        supabase
          .from('geo_locations')
          .select('slug,governorate,district,name_ar,loc_type,lat,lng,ops_status')
          .neq('ops_status', 'hidden'),
      ]);

      const raw = (listRes.data as MarketListing[]) || [];
      setAllListings(raw);

      if (!geoRes.error && geoRes.data) {
        setGeoRows(geoRes.data as GeoLocationRow[]);
      }

      const nowMs = Date.now();
      const activePartners = ((partRes.data as VerifiedPartner[]) || []).filter((p) => {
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
          const found = raw.find((x) => x.id === lid);
          if (found) {
            setSelectedProp(found);
            setMobileView('map');
          }
        }
      }
      setLoading(false);
    };
    fetchAll();

    return () => {
      if (trapTimerRef.current) clearTimeout(trapTimerRef.current);
    };
  }, []);

  // استخراج المحافظات المفعّلة ومحافظات قائمة الانتظار من جدول geo_locations
  const { activeGovs, waitlistGovs, govCenter, govCoordsMap } = useMemo(() => {
    const govEntries = geoRows.filter((r) => r.loc_type === 'governorate');
    const act = govEntries.filter((r) => r.ops_status === 'active');
    const wait = govEntries.filter((r) => r.ops_status === 'waitlist');

    const activeList =
      act.length > 0
        ? act.map((g) => ({ key: g.governorate, label: g.name_ar, center: [g.lat, g.lng] as [number, number] }))
        : [{ key: 'البصرة', label: 'البصرة', center: [30.5085, 47.81] as [number, number] }];

    const waitlistList =
      wait.length > 0
        ? wait.map((g) => ({ key: g.governorate, label: g.name_ar }))
        : [
            { key: 'بغداد', label: 'بغداد' },
            { key: 'النجف', label: 'النجف الأشرف' },
            { key: 'كربلاء', label: 'كربلاء المقدسة' },
            { key: 'أربيل', label: 'أربيل' },
          ];

    const currentGovObj = activeList.find((g) => g.key === selectedGov) || activeList[0];
    const coordsMap: Record<string, [number, number]> = {};
    for (const r of geoRows) {
      if (r.governorate === selectedGov && r.loc_type !== 'governorate') {
        coordsMap[r.name_ar] = [r.lat, r.lng];
      }
    }

    return {
      activeGovs: activeList,
      waitlistGovs: waitlistList,
      govCenter: currentGovObj.center,
      govCoordsMap: coordsMap,
    };
  }, [geoRows, selectedGov]);

  // عقارات المحافظة المفعّلة المختارة حالياً
  const listings = useMemo(() => {
    return allListings.filter((x) => {
      const gov = (x.governorate || 'البصرة').trim();
      if (gov !== selectedGov) return false;
      if (selectedGov === 'البصرة' && NON_BASRA_RE.test([x.title, x.district, x.city].join(' '))) {
        return false;
      }
      return true;
    });
  }, [allListings, selectedGov]);

  const findPartnerForListing = useCallback(
    (item: MarketListing) => {
      const t = normTail(item.owner_phone);
      if (!t || t === ADMIN_TAIL) return null;
      return partners.find((p) => normTail(p.phone_number) === t) || null;
    },
    [partners]
  );

  // تمييز دقيق للمجمعات السكنية مع استثناء عبارات (مقابل / قرب / بجانب مجمع)
  const isCompoundItem = useCallback(
    (item: MarketListing) => {
      const mp = findPartnerForListing(item);
      if (mp?.partner_tier === 'developer') return true;
      if (item.listing_type === 'exit') return true;
      const dist = (item.district || '').trim();
      if (dist.startsWith('مجمع') || dist.startsWith('مدينة ')) return true;
      const cleanedTitle = (item.title || '').replace(PROXIMITY_STRIP_RE, '');
      return COMPOUND_RE.test(cleanedTitle);
    },
    [findPartnerForListing]
  );

  // بناء القائمة الجغرافية ديناميكياً من geo_locations + عقارات المحافظة
  const groupedDistricts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const x of listings) {
      const d = (x.district || '').trim();
      if (d) counts.set(d, (counts.get(d) || 0) + 1);
    }

    const dbComplexes = geoRows
      .filter((r) => r.governorate === selectedGov && r.ops_status === 'active' && r.loc_type === 'complex')
      .map((r) => r.name_ar);
    const dbSubdistricts = geoRows
      .filter((r) => r.governorate === selectedGov && r.ops_status === 'active' && r.loc_type === 'subdistrict')
      .map((r) => r.name_ar);

    const seedComplexes = dbComplexes.length > 0 ? dbComplexes : selectedGov === 'البصرة' ? KEY_BASRA_COMPLEXES : [];
    const seedSubs = dbSubdistricts.length > 0 ? dbSubdistricts : selectedGov === 'البصرة' ? KEY_BASRA_SUBDISTRICTS : [];

    const complexSet = new Set<string>(seedComplexes);
    for (const d of counts.keys()) {
      if (d.startsWith('مجمع') || d.startsWith('مدينة ')) {
        complexSet.add(d);
      }
    }

    const complexes = Array.from(complexSet)
      .map((name) => ({ name, count: counts.get(name) || 0 }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'ar'));

    const activeSubdistricts = Array.from(counts.entries())
      .filter(([name]) => !complexSet.has(name))
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'ar'));

    const activeNames = new Set(activeSubdistricts.map((x) => x.name));
    const requestableSubdistricts = seedSubs.filter(
      (name) => !complexSet.has(name) && !activeNames.has(name)
    );

    const allSearchableLocations = [
      ...complexes.map((x) => ({ name: x.name, count: x.count, isComplex: true })),
      ...activeSubdistricts.map((x) => ({ name: x.name, count: x.count, isComplex: false })),
      ...requestableSubdistricts.map((name) => ({ name, count: 0, isComplex: false })),
    ];

    return { complexes, activeSubdistricts, requestableSubdistricts, allSearchableLocations };
  }, [listings, geoRows, selectedGov]);

  const matchedSearchLocations = useMemo(() => {
    const qNorm = normalizeAr(searchQuery);
    if (qNorm.length < 2) return [];
    return groupedDistricts.allSearchableLocations
      .filter((loc) => normalizeAr(loc.name).includes(qNorm))
      .slice(0, 5);
  }, [searchQuery, groupedDistricts.allSearchableLocations]);

  const detectedLocationName = useMemo(() => {
    if (districtFilter !== 'all') return districtFilter;
    if (matchedSearchLocations.length > 0) return matchedSearchLocations[0].name;
    return '';
  }, [districtFilter, matchedSearchLocations]);

  const filtered = useMemo(() => {
    const qNorm = normalizeAr(searchQuery);
    return listings.filter((item) => {
      if (filterType === 'compound') {
        if (!isCompoundItem(item)) return false;
      } else if (filterType !== 'all' && item.listing_type !== filterType) {
        return false;
      }
      if (districtFilter !== 'all' && item.district !== districtFilter) return false;
      if (qNorm) {
        const hay = normalizeAr(`${item.title} ${item.district} ${item.description || ''}`);
        if (!hay.includes(qNorm)) return false;
      }
      return true;
    });
  }, [listings, filterType, districtFilter, searchQuery, isCompoundItem]);

  const verifiedPhones = useMemo(
    () => partners.map((p) => normTail(p.phone_number)).filter(Boolean),
    [partners]
  );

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

  const currentDistrictLabel =
    districtFilter !== 'all'
      ? districtFilter
      : detectedLocationName || (searchQuery.trim() ? searchQuery.trim() : `أحياء ${selectedGov}`);

  const focusDistrictForMap =
    districtFilter !== 'all' ? districtFilter : detectedLocationName || 'all';

  const isComplexSearch =
    filterType === 'compound' ||
    (currentDistrictLabel !== `أحياء ${selectedGov}` &&
      (currentDistrictLabel.startsWith('مجمع') || currentDistrictLabel.startsWith('مدينة ')));

  const customRequestWaText = isComplexSearch
    ? `السلام عليكم فريق عقار مَخْرَج (${selectedGov})، أبحث عن عقار (شراء كاش/أقساط أو إيجار) داخل (${
        currentDistrictLabel !== `أحياء ${selectedGov}` ? currentDistrictLabel : `مجمع سكني في ${selectedGov}`
      })${searchQuery.trim() && searchQuery.trim() !== currentDistrictLabel ? ` — تفاصيل إضافية: ${searchQuery.trim()}` : ''}. أرجو تزويدي بأفضل العروض المتوفرة حالياً.`
    : `السلام عليكم فريق عقار مَخْرَج (${selectedGov})، أبحث عن عقار في الحي الصغير (${currentDistrictLabel}) ولم أجد طلبي المناسب على الخريطة حالياً${
        searchQuery.trim() && searchQuery.trim() !== currentDistrictLabel ? ` (${searchQuery.trim()})` : ''
      }. أرجو من فريقكم الميداني البحث لي عند مكاتب (${currentDistrictLabel}) وتزويدي بأقرب العروض.`;

  const customRequestWaHref = `https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent(
    customRequestWaText
  )}`;

  const freePartnerWaText =
    filterType === 'compound'
      ? `السلام عليكم إدارة عقار مَخْرَج (${selectedGov})، نحن إدارة مبيعات مجمع سكني ونرغب بإضافة مشروعنا على الخريطة مجاناً لمدة 3 أشهر بدون أي رسوم مقدمة.`
      : `السلام عليكم إدارة عقار مَخْرَج (${selectedGov})، نحن مكتب عقار / مالك مباشر في (${currentDistrictLabel}) ونرغب بنشر عروضنا على الخريطة مجاناً 100% لمدة 3 أشهر بدون أي اشتراك مقدم.`;

  const freePartnerWaHref = `https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent(
    freePartnerWaText
  )}`;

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

      {/* شريط الفلترة ومحول المحافظات الذكي */}
      <div className="bg-white border-b border-slate-200 px-3 sm:px-4 py-2.5 flex flex-col gap-2 shrink-0 z-20">
        <div className="flex items-center justify-between gap-2 overflow-x-auto pb-0.5">
          <div className="flex items-center gap-1.5 shrink-0">
            {/* محول المحافظات (البصرة مفعّلة + بقية العراق قائمة انتظار ذكية) */}
            <select
              aria-label="اختيار المحافظة"
              value={selectedGov}
              onChange={(e) => {
                const val = e.target.value;
                if (val.startsWith('waitlist:')) {
                  setWaitlistModalGov(val.replace('waitlist:', ''));
                } else {
                  setSelectedGov(val);
                  setDistrictFilter('all');
                  setSelectedProp(null);
                }
              }}
              className="px-2.5 py-2 rounded-xl text-xs font-black bg-emerald-600 text-white shadow outline-none cursor-pointer"
            >
              <optgroup label="✅ المحافظات المفعّلة الآن">
                {activeGovs.map((g) => (
                  <option key={g.key} value={g.key} className="bg-white text-slate-900 font-bold">
                    📍 {g.label}
                  </option>
                ))}
              </optgroup>
              <optgroup label="🇮🇶 محافظات التوسع القادمة (قائمة الانتظار)">
                {waitlistGovs.map((g) => (
                  <option
                    key={g.key}
                    value={`waitlist:${g.label}`}
                    className="bg-white text-slate-700 font-bold"
                  >
                    🔒 {g.label} (قريباً)
                  </option>
                ))}
              </optgroup>
            </select>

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
            href={freePartnerWaHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              trackMetaEvent('Lead', { source: 'explore_free_3m_partner_cta' });
              logMapClick({
                district: currentDistrictLabel,
                listing_type: filterType === 'compound' ? 'developer' : 'office_free_3m',
                click_type: 'free_3m_partner_cta',
              });
            }}
            className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-extrabold bg-emerald-50 text-emerald-900 border border-emerald-300 px-3 py-2 rounded-xl hover:bg-emerald-100 transition-colors whitespace-nowrap shrink-0"
          >
            {filterType === 'compound'
              ? '🏗️ لإدارات المجمعات: انشر مجاناً 3 أشهر'
              : '🏢 للمكاتب والملاك: انشر مجاناً 3 أشهر'}
          </a>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:items-center gap-2">
          <select
            value={districtFilter}
            onChange={(e) => {
              setDistrictFilter(e.target.value);
              setSelectedProp(null);
            }}
            className="p-2 rounded-xl bg-slate-50 border border-slate-200 font-bold text-sm sm:text-xs text-slate-800 outline-none focus:border-emerald-600 sm:w-56"
          >
            <option value="all">📍 كل أحياء ومجمعات {selectedGov}</option>

            {groupedDistricts.complexes.length > 0 && (
              <optgroup label={`🏗️ المجمعات السكنية في ${selectedGov}`}>
                {groupedDistricts.complexes.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.count > 0 ? `${c.name} (${c.count})` : `${c.name} (اطلب مباشرة)`}
                  </option>
                ))}
              </optgroup>
            )}

            <optgroup label="📍 الأحياء الصغيرة والمقاطعات (عروض متاحة)">
              {groupedDistricts.activeSubdistricts.map((d) => (
                <option key={d.name} value={d.name}>
                  {d.name} ({d.count})
                </option>
              ))}
            </optgroup>

            {groupedDistricts.requestableSubdistricts.length > 0 && (
              <optgroup label="🔍 أحياء صغيرة أخرى (اطلب عقارك فيها مباشرة)">
                {groupedDistricts.requestableSubdistricts.map((name) => (
                  <option key={name} value={name}>
                    {name} (طلب مباشر)
                  </option>
                ))}
              </optgroup>
            )}
          </select>

          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث بالحي الصغير (حي بغداد، الأكوات، كوت الحجاج...)"
            className="p-2 rounded-xl bg-slate-50 border border-slate-200 font-semibold text-sm sm:text-xs text-slate-800 outline-none focus:border-emerald-600 sm:flex-1 sm:max-w-xs"
          />

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'default' | 'price_asc' | 'price_desc')}
            className="col-span-2 sm:col-span-1 p-2 rounded-xl bg-slate-50 border border-slate-200 font-bold text-xs text-slate-800 outline-none focus:border-emerald-600 sm:w-40"
          >
            <option value="default">✨ الأحدث والموثّق</option>
            <option value="price_asc">⬇️ الأرخص أولاً</option>
            <option value="price_desc">⬆️ الأعلى سعراً</option>
          </select>

          <div className="hidden md:flex items-center gap-3 text-[11px] font-bold text-slate-500 mr-auto">
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-sky-600 inline-block" /> بيع وأراضي
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-violet-600 inline-block" /> مجمعات سكنية
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block" /> إيجار
            </span>
          </div>
        </div>

        {/* اقتراحات فورية للأحياء الصغيرة والمجمعات المطابقة للبحث */}
        {districtFilter === 'all' && matchedSearchLocations.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pt-0.5">
            <span className="text-[11px] font-extrabold text-slate-500 shrink-0">
              📍 انتقال سريع للحي:
            </span>
            {matchedSearchLocations.map((loc) => (
              <button
                key={loc.name}
                type="button"
                onClick={() => {
                  setDistrictFilter(loc.name);
                  setSearchQuery('');
                  setSelectedProp(null);
                }}
                className="shrink-0 text-[11px] font-black bg-emerald-50 hover:bg-emerald-600 text-emerald-900 hover:text-white border border-emerald-300 px-2.5 py-1 rounded-lg transition-colors"
              >
                {loc.isComplex ? '🏗️ ' : '📍 '}
                {loc.name} {loc.count > 0 ? `(${loc.count})` : '(طلب مباشر)'}
              </button>
            ))}
          </div>
        )}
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
                خريطة أحياء {selectedGov} — لا للسعر عالخاص
              </h1>
              <p className="text-xs text-slate-500 font-semibold mt-0.5">
                {loading
                  ? 'جاري تحميل العروض...'
                  : `${filtered.length} عقار متاح في ${currentDistrictLabel} بأسعار واضحة`}
              </p>
            </div>
            <Link
              href="/add"
              className="sm:hidden text-[11px] font-black bg-emerald-600 text-white px-2.5 py-1.5 rounded-lg shrink-0"
            >
              + اعرض مجاناً
            </Link>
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
                🧭 شلون تشتري أو تستأجر عبر خريطة {selectedGov}؟
              </div>
              <div className="text-[11px] text-slate-700 space-y-0.5 font-semibold">
                <div>1️⃣ اختر الحي الصغير أو المجمع السكني من القائمة (مثلاً حي بغداد، الأكوات، كوت الحجاج، النرجس).</div>
                <div>2️⃣ اضغط على أي دبوس لتشوف السعر المعلن ونسّق المعاينة مباشرة عبر فريقنا الميداني.</div>
                <div>3️⃣ ما لقيت طلبك؟ اضغط «اطلب عقارك الآن» وفريقنا الميداني يجيبلك العروض من مكاتب الحي.</div>
              </div>
            </div>
          )}

          {/* بطاقة الحالة 2 و 3: اطلب عقارك بالحي الصغير أو المجمع السكني */}
          <div className="mx-3 mt-2.5 p-3 rounded-2xl bg-slate-900 text-white border border-emerald-500/40 flex items-center justify-between gap-2.5 shadow-sm">
            <div className="min-w-0">
              <div className="text-[11px] font-black text-emerald-300">
                {isComplexSearch
                  ? `🏗️ تبحث عن وحدة داخل (${currentDistrictLabel})؟`
                  : `🎯 ما لقيت طلبك في (${currentDistrictLabel})؟`}
              </div>
              <div className="text-[10px] font-semibold text-slate-300 mt-0.5 leading-snug">
                {isComplexSearch
                  ? 'نرتبلك أفضل عروض الكاش والأقساط والإيجار بالمجمع مباشرة'
                  : 'فريقنا الميداني يتواصل مع مكاتب الحي الصغير ويجيبلك الأنسب'}
              </div>
            </div>
            <a
              href={customRequestWaHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                trackMetaEvent('Lead', {
                  source: isComplexSearch ? 'explore_complex_request' : 'explore_subdistrict_request',
                  district: currentDistrictLabel,
                });
                logMapClick({
                  district: currentDistrictLabel,
                  listing_type: isComplexSearch ? 'complex_request' : 'subdistrict_request',
                  click_type: isComplexSearch ? 'case3_complex_cta' : 'case2_subdistrict_cta',
                });
              }}
              className="shrink-0 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-[11px] px-3 py-2 rounded-xl transition-colors"
            >
              اطلب عقارك
            </a>
          </div>

          {/* بانر النشر المجاني 3 أشهر للمكاتب والملاك */}
          <div className="mx-3 mt-2 p-2.5 rounded-2xl bg-gradient-to-l from-emerald-50 to-white border border-emerald-200 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[11px] font-black text-slate-900">
                🏢 صاحب مكتب عقار أو مالك في ({currentDistrictLabel})؟
              </div>
              <div className="text-[10px] font-bold text-slate-600 mt-0.5">
                النشر على الخريطة مجاني 100% لمدة 3 أشهر — بدون أي اشتراك مقدم
              </div>
            </div>
            <a
              href={freePartnerWaHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                trackMetaEvent('Lead', {
                  source: 'explore_sidebar_free_3m',
                  district: currentDistrictLabel,
                });
                logMapClick({
                  district: currentDistrictLabel,
                  listing_type: 'office_free_3m',
                  click_type: 'free_3m_sidebar_cta',
                });
              }}
              className="shrink-0 bg-slate-900 hover:bg-emerald-600 text-white font-black text-[11px] px-3 py-2 rounded-xl transition-colors"
            >
              انشر مجاناً
            </a>
          </div>

          <div className="p-3 space-y-2.5">
            {!loading && filtered.length === 0 && (
              <div className="text-center py-8 px-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                <div className="text-2xl">📍</div>
                <p className="text-slate-800 font-black text-sm">
                  لا توجد عروض منشورة حالياً في ({currentDistrictLabel})
                </p>
                <p className="text-slate-600 font-semibold text-xs leading-relaxed">
                  {isComplexSearch
                    ? 'دزّلنا مواصفات الوحدة وميزانيتك، وفريقنا الميداني يجيبلك أحدث عروض المجمع مباشرة.'
                    : 'دزّلنا طلبك (مساحة + ميزانية)، ومدير عملياتنا الميداني يتواصل مباشرة مع مكاتب هذا الحي الصغير ويوفرلك الأنسب.'}
                </p>
                <div className="flex flex-col gap-2 pt-1">
                  <a
                    href={customRequestWaHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      trackMetaEvent('Lead', {
                        source: 'explore_empty_state_request',
                        district: currentDistrictLabel,
                      });
                      logMapClick({
                        district: currentDistrictLabel,
                        listing_type: isComplexSearch ? 'complex_request' : 'subdistrict_request',
                        click_type: 'empty_state_request_cta',
                      });
                    }}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-3 rounded-xl font-black text-xs shadow transition-colors"
                  >
                    💬 اطلب عقارك في ({currentDistrictLabel}) الآن مجاناً
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setFilterType('all');
                      setDistrictFilter('all');
                      setSearchQuery('');
                    }}
                    className="bg-white border border-slate-300 text-slate-800 px-4 py-2 rounded-xl font-bold text-xs hover:bg-slate-100"
                  >
                    عرض كل عقارات {selectedGov} ({listings.length})
                  </button>
                </div>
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
                    {isDevPartner ? (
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
            focusDistrict={focusDistrictForMap}
            geoCoordsMap={govCoordsMap}
            defaultCenter={govCenter}
            governorateLabel={selectedGov}
          />

          {selectedProp && (
            <div className="absolute bottom-16 md:bottom-4 left-1/2 -translate-x-1/2 md:translate-x-0 md:left-5 w-[94%] md:w-[390px] bg-white rounded-3xl shadow-2xl overflow-hidden z-[500] border border-slate-200 max-h-[82%] overflow-y-auto">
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
                  isCompoundItem(selectedProp) ? (
                    <span className="absolute top-2.5 right-2.5 bg-violet-700 text-white text-xs font-black px-3 py-1 rounded-full shadow z-10">
                      🏗️ مجمع سكني
                    </span>
                  ) : null
                }
              />

              <div className="p-3.5 sm:p-5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-500">
                    📍 {selectedGov} — {selectedProp.district}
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
                  const isDevPartner = mp?.partner_tier === 'developer';
                  const isOfficePartner = Boolean(mp && !isDevPartner);
                  const isComp = isCompoundItem(selectedProp);

                  const badgeText = isDevPartner
                    ? `✓ مجمع سكني معتمد — ${mp?.company_name}`
                    : isOfficePartner
                    ? `✓ مكتب عقار موثّق — ${mp?.company_name}`
                    : isComp
                    ? `🏗️ عرض مجمع سكني في ${selectedGov}`
                    : `📍 عرض على خريطة ${selectedGov} — تنسيق فوري`;

                  const waText = `السلام عليكم فريق عقار مَخْرَج (${selectedGov})، مهتم بهذا العرض على الخريطة: (${selectedProp.title}) في (${selectedProp.district}) بسعر ${formatListingPrice(selectedProp)} [#${selectedProp.id.slice(0, 6)}]${
                    mp?.company_name ? ` — (${mp.company_name})` : ''
                  }. أريد التأكد من توفره وترتيب المعاينة مع البائع أو استلام أقرب البدائل في (${selectedProp.district}).`;

                  const ctaText = isComp
                    ? `💬 استفسار وتنسيق معاينة في (${selectedProp.district})`
                    : `💬 تأكيد التوفر وترتيب المعاينة (${selectedProp.district})`;

                  return (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-[10px] font-black px-2.5 py-1 rounded-full ${
                            isComp
                              ? 'bg-violet-100 text-violet-900'
                              : isOfficePartner
                              ? 'bg-emerald-100 text-emerald-900'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {badgeText}
                        </span>
                        <Link
                          href="/add"
                          className="text-[10px] font-black text-emerald-700 hover:underline"
                        >
                          + اعرض عقارك مجاناً
                        </Link>
                      </div>

                      <a
                        href={`https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent(waText)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => {
                          trackMetaEvent('Lead', {
                            content_name: selectedProp.title,
                            district: selectedProp.district,
                            source: 'explore_case1_map_inquiry',
                          });
                          logMapClick({
                            listing_id: selectedProp.id,
                            district: selectedProp.district,
                            listing_type: selectedProp.listing_type,
                            click_type: isComp ? 'case3_complex_listing' : 'case1_buyer_inquiry',
                            partner_id: mp?.id || null,
                          });
                        }}
                        className={`block w-full text-white text-center font-extrabold py-3 rounded-xl text-xs sm:text-sm transition-colors ${
                          isComp
                            ? 'bg-violet-700 hover:bg-violet-800'
                            : 'bg-emerald-600 hover:bg-emerald-700'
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
                        click_type: 'case6_services_cta',
                      });
                    }}
                    className="block w-full text-center bg-emerald-50 hover:bg-emerald-100 text-emerald-950 border-2 border-emerald-300 font-black py-2.5 px-3 rounded-xl text-xs transition-colors leading-relaxed"
                  >
                    {isLandListing(selectedProp)
                      ? `🏗️ احسب تكلفة بناء هذه الأرض في ${selectedProp.district} مجاناً ←`
                      : `🛠️ احسب تكلفة ترميم أو تشطيب هذا العقار في ${selectedProp.district} ←`}
                  </Link>
                )}

                {selectedProp.listing_type !== 'rent' ? (
                  <div className="grid grid-cols-2 gap-2">
                    <a
                      href={`https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent(
                        `السلام عليكم فريق عقار مَخْرَج (${selectedGov})، أرغب بـ (مراوس / مقايضة) عقار في منطقة (${selectedProp.district}) وأريد عرض تفاصيل عقاري والمطلوب.`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() =>
                        logMapClick({
                          listing_id: selectedProp.id,
                          district: selectedProp.district,
                          listing_type: 'swap',
                          click_type: 'case5_swap_click',
                        })
                      }
                      className="block text-center bg-amber-50 hover:bg-amber-100 text-amber-950 border border-amber-300 font-extrabold py-2 px-2 rounded-xl text-[11px] transition-colors"
                    >
                      🔄 طلب مراوس بهذا الحي
                    </a>
                    <Link
                      href="/verify"
                      className="block text-center bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-200 font-extrabold py-2 px-2 rounded-xl text-[11px] transition-colors"
                    >
                      🛡️ فحص الطابو والسند
                    </Link>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <a
                      href={`https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent(
                        `السلام عليكم فريق عقار مَخْرَج (${selectedGov})، أبحث عن إيجار بديل مشابه في الحي الصغير (${selectedProp.district}) وأرجو تزويدي بالمتوفر.`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() =>
                        logMapClick({
                          listing_id: selectedProp.id,
                          district: selectedProp.district,
                          listing_type: 'rent',
                          click_type: 'case2_rent_alt_click',
                        })
                      }
                      className="block text-center bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-200 font-extrabold py-2 px-2 rounded-xl text-[11px] transition-colors"
                    >
                      🔍 اطلب إيجار بديل بالحي
                    </a>
                    <a
                      href={`https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent(
                        `السلام عليكم فريق عقار مَخْرَج (مخرج لوجستيك)، أرغب بطلب خدمة نقل أثاث وعفش في ${selectedGov} (منطقة ${selectedProp.district}).`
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
                      احسب التكلفة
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

      {/* نافذة قائمة الانتظار الذكية للمحافظات غير المفعّلة بعد (تمنع الخرائط الفارغة وتجمع الشركاء) */}
      {waitlistModalGov && (
        <div
          className="fixed inset-0 z-[900] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setWaitlistModalGov(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 text-right"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-black bg-amber-100 text-amber-950 px-3 py-1 rounded-full">
                🇮🇶 قريباً في {waitlistModalGov}
              </span>
              <button
                type="button"
                onClick={() => setWaitlistModalGov(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold"
              >
                ✕
              </button>
            </div>

            <h2 className="text-xl font-black text-slate-900 leading-snug">
              الانطلاق القادم لخريطة «عقار مخرج» في ({waitlistModalGov})
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-medium">
              لأننا نلتزم بأسعار معلنة حقيقية ومتابعة ميدانية فعلية، تعمل الخريطة الحية حالياً في
              محافظة <strong>البصرة</strong> بالكامل، ونُجهّز شبكة المكاتب الشريكة في{' '}
              <strong>({waitlistModalGov})</strong> قبل فتحها للجمهور.
            </p>

            <div className="space-y-2.5 pt-1">
              <Link
                href="/b2b"
                onClick={() => setWaitlistModalGov(null)}
                className="block w-full text-center bg-emerald-600 hover:bg-emerald-700 text-white font-black py-3.5 px-4 rounded-2xl text-xs sm:text-sm shadow transition"
              >
                🏢 صاحب مكتب عقار أو مجمع في {waitlistModalGov}؟ احجز أولوية التأسيس مجاناً
              </Link>
              <a
                href={`https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent(
                  `السلام عليكم إدارة عقار مَخْرَج، أتواصل معكم من محافظة (${waitlistModalGov}) وأرغب بتسجيل مكتبنا / طلبي ضمن قائمة أولوية الانطلاق في (${waitlistModalGov}).`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  trackMetaEvent('Lead', { source: 'explore_waitlist_gov_wa', district: waitlistModalGov })
                }
                className="block w-full text-center bg-slate-900 hover:bg-slate-800 text-white font-extrabold py-3 px-4 rounded-2xl text-xs sm:text-sm transition"
              >
                💬 سجّل عبر الواتساب لأولوية الإطلاق في ({waitlistModalGov})
              </a>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}