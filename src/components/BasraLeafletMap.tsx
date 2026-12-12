'use client';

import { useEffect, useMemo, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export interface MarketListing {
  id: string;
  title: string;
  description: string | null;
  city: string;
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
}

const COMPOUND_PIN_RE = /مجمع|عين البصرة|درة البصرة|السياب|برج البصرة|الأمل|الامل|الآمال|الامال|النرجس|الفرح|الرفاه|الجوهرة|نخيل البصرة/;

const BASRA_CENTER: [number, number] = [30.5085, 47.81];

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

// توزيع حلزوني ذكي مع حماية ضد الإحداثيات الفارغة أو غير الصالحة
function spreadOverlappingCoords(items: MarketListing[]) {
  const buckets = new Map<string, number>();
  return items.map((item) => {
    const rawLat = Number(item.lat);
    const rawLng = Number(item.lng);
    const baseLat = Number.isFinite(rawLat) && rawLat !== 0 ? rawLat : BASRA_CENTER[0];
    const baseLng = Number.isFinite(rawLng) && rawLng !== 0 ? rawLng : BASRA_CENTER[1];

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

export default function BasraLeafletMap({ listings, selectedId, onSelect, verifiedPhones = [] }: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  const dispersed = useMemo(() => spreadOverlappingCoords(listings), [listings]);
  const dispersedRef = useRef(dispersed);
  dispersedRef.current = dispersed;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: BASRA_CENTER,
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

  // رسم الدبابيس فقط عند تغيّر القائمة أو العقار المختار (بدون إعادة رسم بسبب تغيّر دوال الأب)
  useEffect(() => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    dispersed.forEach(({ item, lat, lng }) => {
      const isSelected = item.id === selectedId;
      const shortPrice = formatPinPrice(item);

      const isCompound = item.listing_type === 'exit' || COMPOUND_PIN_RE.test(item.title + ' ' + item.district);
      const phoneTail = (item.owner_phone || '').replace(/\D/g, '').slice(-10);
      const isVerified = Boolean(item.is_vip || (phoneTail && verifiedPhones.includes(phoneTail)));
      const bg = isSelected
        ? '#0f172a'
        : item.is_vip
        ? '#d97706'
        : isCompound
        ? '#7c3aed'
        : item.listing_type === 'sale'
        ? '#0284c7'
        : '#059669';
      const border = isSelected ? '#10b981' : item.is_vip ? '#fef3c7' : isVerified ? '#a7f3d0' : '#ffffff';
      const badge = item.is_vip ? '★ ' : isVerified ? '✓ ' : isCompound ? '🏗️ ' : '';

      const icon = L.divIcon({
        className: 'custom-price-pin',
        html: `<div style="background:${bg};color:#fff;border:2px solid ${border};padding:4px 8px;border-radius:9px;font-weight:800;font-size:11px;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,0.25);display:inline-flex;align-items:center;gap:3px;font-family:sans-serif;direction:rtl;">${badge}${shortPrice}</div>`,
        iconSize: [0, 0],
        iconAnchor: [34, 14],
      });

      const marker = L.marker([lat, lng], {
        icon,
        zIndexOffset: isSelected ? 1000 : item.is_vip ? 650 : isVerified ? 500 : isCompound ? 300 : 100,
      });

      marker.on('click', () => onSelectRef.current(item));
      marker.addTo(layer);
    });
  }, [dispersed, selectedId, verifiedPhones]);

  // تحريك الكاميرا بهدوء وبدون أنيميشن ثقيل على الموبايل لمنع انهيار iOS Safari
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
    map.setView(BASRA_CENTER, 12, { animate: !isMobile });
  };

  return (
    <div className="relative w-full h-full">
      <div ref={containerRef} className="w-full h-full z-0" />
      <button
        type="button"
        onClick={handleRecenter}
        className="absolute top-3 right-3 z-[400] bg-white/95 hover:bg-slate-900 hover:text-white text-slate-900 border border-slate-200 shadow-lg px-3 py-2 rounded-xl text-xs font-extrabold transition-colors"
      >
        🎯 مركز البصرة
      </button>
    </div>
  );
}