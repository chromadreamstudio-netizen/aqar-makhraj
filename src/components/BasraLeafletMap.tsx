'use client';

import { useEffect, useMemo, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export interface MarketListing {
  id: string;
  title: string;
  description: string | null;
  city: string;
  governorate?: string | null;
  district: string;
  listing_type: 'rent' | 'sale' | 'exit' | 'swap';
  property_category: string;
  condition: 'skeleton' | 'old' | 'normal' | 'finished' | 'vip';
  area_sqm: number | null;
  rooms: number | null;
  price: number;
  currency: 'USD' | 'IQD';
  price_period: string | null;
  lat: number;
  lng: number;
  image_url: string | null;
  owner_phone: string;
  is_vip: boolean;
  status: string;
  created_at: string;
}

interface Props {
  listings: MarketListing[];
  selectedId: string | null;
  onSelect: (item: MarketListing) => void;
  verifiedPhones?: string[];
  focusDistrict?: string;
  geoCoordsMap?: Record<string, [number, number]>;
  defaultCenter?: [number, number];
  governorateLabel?: string;
}

const COMPOUND_PIN_RE =
  /مجمع|عين البصرة|درة البصرة|السياب|برج البصرة|الأمل|الامل|الآمال|الامال|النرجس|الفرح|الرفاه|الجوهرة|الجوهره|السندباد|ضفاف البصرة|أفق البصرة|افق البصرة|الفردوس|بوابة البصرة|النخيل|اللؤلؤة|بسماية|بسمايه|بوابة العراق|إمباير|دريم سيتي/;

const PROXIMITY_STRIP_RE =
  /(?:مقابل|قرب|بالقرب\s+من|بجانب|خلف|يم|قريب\s+من|قريب\s+على)\s+(?:مجمع\s+|مدينة\s+)?\S+(?:\s+\S+)?/g;

export function isActualCompoundListing(
  item: Pick<MarketListing, 'listing_type' | 'title' | 'district'>
): boolean {
  if (item.listing_type === 'exit') return true;
  const dist = (item.district || '').trim();
  if (dist.startsWith('مجمع') || dist.startsWith('مدينة ')) return true;
  const cleanedTitle = (item.title || '').replace(PROXIMITY_STRIP_RE, '');
  return COMPOUND_PIN_RE.test(cleanedTitle);
}

const BASRA_CENTER: [number, number] = [30.5085, 47.81];

export const SUBDISTRICT_COORDS: Record<string, [number, number]> = {
  'مجمع الأمل السكني': [30.483, 47.81],
  'مجمع النرجس السكني': [30.485, 47.848],
  'مجمع السندباد السكني': [30.474, 47.855],
  'مجمع الجوهرة السكني': [30.528, 47.835],
  'مجمع الرفاه السكني': [30.515, 47.858],
  'مجمع الفرح السكني': [30.53, 47.874],
  'مجمع شط العرب السكني': [30.522, 47.876],
  'مجمع ضفاف البصرة': [30.512, 47.848],
  'مجمع عين البصرة': [30.514, 47.852],
  'مجمع أفق البصرة': [30.495, 47.855],
  'مجمع الفردوس السكني': [30.502, 47.86],
  'مجمع بوابة البصرة': [30.47, 47.825],
  'مجمع النخيل السكني': [30.465, 47.86],
  'شط العرب - الأكوات الثالثة': [30.536, 47.893],
  'شط العرب - الأكوات الثانية': [30.532, 47.885],
  'شط العرب - الأكوات الأولى': [30.528, 47.878],
  'شط العرب - الأكوات': [30.532, 47.884],
  'شط العرب - حي الموظفين': [30.518, 47.88],
  'شط العرب - الفيحاء': [30.526, 47.895],
  'شط العرب - باب الهوى': [30.512, 47.872],
  'شط العرب - الصالحية': [30.498, 47.868],
  'شط العرب - العجيراوية الشمالية': [30.562, 47.865],
  'شط العرب - مقاطعة الأساتذة': [30.52, 47.89],
  'شط العرب - حي النور': [30.51, 47.885],
  'شط العرب - الكرمة (كرمة علي)': [30.585, 47.78],
  'التنومة': [30.524, 47.868],
  'شط العرب': [30.525, 47.875],
  'العشار': [30.5085, 47.835],
  'الجزائر': [30.511, 47.826],
  'الطويسة': [30.5015, 47.823],
  'البراضعية': [30.494, 47.844],
  'الحكيمية': [30.525, 47.814],
  'دور الضباط': [30.528, 47.818],
  'الجبيلة': [30.534, 47.813],
  'الجنينة': [30.543, 47.806],
  'بريهة': [30.517, 47.832],
  'الجمعيات': [30.516, 47.8],
  'المشراق': [30.513, 47.819],
  'التحسينية': [30.506, 47.816],
  'العباسية': [30.509, 47.822],
  'مناوي لجم': [30.491, 47.832],
  'مناوي باشا': [30.498, 47.838],
  'الأندلس': [30.519, 47.812],
  'الجمهورية': [30.514, 47.795],
  'الأصمعي القديم': [30.523, 47.793],
  'الأصمعي الجديد': [30.528, 47.786],
  'حي الحسين': [30.505, 47.775],
  'الحيانية': [30.509, 47.782],
  'خمسة ميل': [30.547, 47.778],
  'الفنجانية (المعقل)': [30.558, 47.788],
  'المعقل': [30.556, 47.794],
  'الأبلّة': [30.518, 47.839],
  'النجيبية': [30.568, 47.785],
  'الأمن الداخلي': [30.492, 47.798],
  'حي المهندسين': [30.478, 47.798],
  'حي الخضراء': [30.489, 47.79],
  'حي الخليج': [30.482, 47.805],
  'حي القضاء': [30.485, 47.818],
  'حي الكفاءات': [30.495, 47.795],
  'حي الجامعة': [30.497, 47.808],
  'حي النرجس': [30.486, 47.844],
  'توزيع الصحة': [30.474, 47.792],
  'القبلة - حي بغداد': [30.462, 47.778],
  'الطوبة والنخيلة': [30.535, 47.745],
  'القبلة': [30.468, 47.786],
  'أبو الخصيب - كوت الحجاج': [30.468, 47.872],
  'أبو الخصيب - حمدان': [30.459, 47.895],
  'أبو الخصيب - مهيجران': [30.453, 47.908],
  'أبو الخصيب - نهر خوز': [30.446, 47.94],
  'أبو الخصيب - الفيروزية': [30.462, 47.884],
  'أبو الخصيب - السيمر': [30.447, 47.915],
  'أبو الخصيب - جيكور': [30.435, 47.955],
  'أبو الخصيب': [30.443, 47.925],
  'الزبير - المربد القديم': [30.398, 47.71],
  'الزبير - المربد الجديد': [30.404, 47.718],
  'الزبير - الدريهمية': [30.38, 47.69],
  'الزبير - الشعيبة': [30.425, 47.67],
  'خور الزبير': [30.205, 47.88],
  'أم قصر': [30.036, 47.919],
  'سفوان': [30.11, 47.715],
  'الزبير': [30.389, 47.702],
  'الهارثة': [30.655, 47.752],
  'القرنة': [31.015, 47.435],
  'الدير': [30.805, 47.575],
  'المدينة': [30.96, 47.27],
  'الفاو': [29.974, 48.473],
};

function findSubdistrictCoord(
  district: string,
  coordsDict: Record<string, [number, number]>
): [number, number] | null {
  const clean = (district || '').trim();
  if (!clean) return null;
  if (coordsDict[clean]) return coordsDict[clean];
  for (const [k, coords] of Object.entries(coordsDict)) {
    if (clean.includes(k) || k.includes(clean)) {
      return coords;
    }
  }
  return null;
}

function formatPinPrice(item: MarketListing): string {
  const num = Number(item.price) || 0;
  if (item.currency === 'USD') {
    return `$${num.toLocaleString()}`;
  }
  if (num < 10000) {
    return `${num}م د.ع`;
  }
  if (num >= 1_000_000) {
    const m = num / 1_000_000;
    return `${Number(m.toFixed(1))}م د.ع`;
  }
  return `${Math.round(num / 1000)} ألف`;
}

function spreadOverlappingCoords(
  items: MarketListing[],
  coordsDict: Record<string, [number, number]>,
  center: [number, number]
) {
  const buckets = new Map<string, number>();
  return items.map((item) => {
    const rawLat = Number(item.lat);
    const rawLng = Number(item.lng);
    const isInvalid =
      !Number.isFinite(rawLat) || !Number.isFinite(rawLng) || rawLat === 0 || rawLng === 0;
    const isGenericCenter =
      Math.abs(rawLat - center[0]) < 0.004 && Math.abs(rawLng - center[1]) < 0.004;

    const subCoord = findSubdistrictCoord(item.district, coordsDict);
    let baseLat = isInvalid ? center[0] : rawLat;
    let baseLng = isInvalid ? center[1] : rawLng;

    if ((isInvalid || isGenericCenter) && subCoord) {
      baseLat = subCoord[0];
      baseLng = subCoord[1];
    }

    const key = `${Math.round(baseLat * 250)}_${Math.round(baseLng * 250)}`;
    const idx = buckets.get(key) || 0;
    buckets.set(key, idx + 1);
    if (idx === 0) {
      return { item, lat: baseLat, lng: baseLng };
    }
    const angle = idx * 2.39996;
    const radius = 0.0022 * Math.sqrt(idx);
    return {
      item,
      lat: baseLat + Math.cos(angle) * radius,
      lng: baseLng + Math.sin(angle) * radius * 1.15,
    };
  });
}

export default function BasraLeafletMap({
  listings,
  selectedId,
  onSelect,
  verifiedPhones = [],
  focusDistrict,
  geoCoordsMap,
  defaultCenter = BASRA_CENTER,
  governorateLabel = 'البصرة',
}: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  const mergedCoords = useMemo(
    () => ({ ...SUBDISTRICT_COORDS, ...(geoCoordsMap || {}) }),
    [geoCoordsMap]
  );

  const dispersed = useMemo(
    () => spreadOverlappingCoords(listings, mergedCoords, defaultCenter),
    [listings, mergedCoords, defaultCenter]
  );
  const dispersedRef = useRef(dispersed);
  dispersedRef.current = dispersed;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: defaultCenter,
      zoom: 12,
      zoomControl: true,
      preferCanvas: true,
      fadeAnimation: false,
      markerZoomAnimation: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
      keepBuffer: 1,
    }).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    let resizeTimer: ReturnType<typeof setTimeout> | null = null;
    const ro = new ResizeObserver(() => {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        try {
          if (mapRef.current && containerRef.current && containerRef.current.offsetWidth > 0) {
            mapRef.current.invalidateSize({ animate: false });
          }
        } catch {
          // تجاهل أي خطأ عابر أثناء تبديل العرض
        }
      }, 180);
    });
    ro.observe(containerRef.current);

    return () => {
      if (resizeTimer) clearTimeout(resizeTimer);
      ro.disconnect();
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
    try {
      map.setView(defaultCenter, 12, { animate: !isMobile });
    } catch {
      // تجاهل أي تعارض حركي
    }
  }, [defaultCenter]);

  useEffect(() => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    dispersed.forEach(({ item, lat, lng }) => {
      const isSelected = item.id === selectedId;
      const shortPrice = formatPinPrice(item);

      const isCompound = isActualCompoundListing(item);
      const phoneTail = (item.owner_phone || '').replace(/\D/g, '').slice(-10);
      const isVerified = Boolean(item.is_vip || (phoneTail && verifiedPhones.includes(phoneTail)));
      const bg = isSelected
        ? '#0f172a'
        : isCompound
        ? '#7c3aed'
        : item.listing_type === 'sale'
        ? '#0284c7'
        : '#059669';
      const border = isSelected ? '#10b981' : isVerified ? '#a7f3d0' : '#ffffff';
      const badge = isVerified ? '✓ ' : isCompound ? '🏗️ ' : '';

      const icon = L.divIcon({
        className: 'custom-price-pin',
        html: `<div style="background:${bg};color:#fff;border:2px solid ${border};padding:4px 8px;border-radius:9px;font-weight:800;font-size:11px;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,0.25);display:inline-flex;align-items:center;gap:3px;font-family:sans-serif;direction:rtl;">${badge}${shortPrice}</div>`,
        iconSize: [0, 0],
        iconAnchor: [34, 14],
      });

      const marker = L.marker([lat, lng], {
        icon,
        zIndexOffset: isSelected ? 1000 : isVerified ? 500 : isCompound ? 300 : 100,
      });

      marker.bindTooltip(`${item.district} • ${shortPrice}`, {
        direction: 'top',
        offset: [0, -10],
      });
      marker.on('click', () => onSelectRef.current(item));
      marker.addTo(layer);
    });
  }, [dispersed, selectedId, verifiedPhones]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focusDistrict || focusDistrict === 'all' || focusDistrict === 'الكل') return;
    const coords = findSubdistrictCoord(focusDistrict, mergedCoords);
    const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
    try {
      if (coords) {
        map.setView(coords, 14, { animate: !isMobile });
      } else if (dispersedRef.current.length > 0) {
        const first = dispersedRef.current[0];
        map.setView([first.lat, first.lng], 14, { animate: !isMobile });
      }
    } catch {
      // تجاهل أي تعارض حركي
    }
  }, [focusDistrict, mergedCoords]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedId) return;

    const target = dispersedRef.current.find((x) => x.item.id === selectedId);
    if (!target) return;

    const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
    const nextZoom = Math.max(map.getZoom(), 14);
    try {
      if (isMobile) {
        map.setView([target.lat, target.lng], nextZoom, { animate: false });
      } else {
        map.panTo([target.lat, target.lng], { animate: true, duration: 0.4 });
      }
    } catch {
      // تجاهل أي تعارض حركي
    }
  }, [selectedId]);

  const handleRecenter = () => {
    const map = mapRef.current;
    if (!map) return;
    const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
    map.setView(defaultCenter, 12, { animate: !isMobile });
  };

  return (
    <div className="relative w-full h-full">
      <div ref={containerRef} className="w-full h-full z-0" />
      <button
        type="button"
        onClick={handleRecenter}
        className="absolute top-3 right-3 z-[400] bg-white/95 hover:bg-slate-900 hover:text-white text-slate-900 border border-slate-200 shadow-lg px-3 py-2 rounded-xl text-xs font-extrabold transition-colors"
      >
        🎯 مركز {governorateLabel}
      </button>
    </div>
  );
}