'use client';

import { useEffect, useRef } from 'react';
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

// توزيع حلزوني ذكي يمنع تكدّس الدبابيس فوق نفس النقطة
function spreadOverlappingCoords(items: MarketListing[]) {
  const buckets = new Map<string, number>();
  return items.map((item) => {
    const key = `${Math.round(item.lat * 250)}_${Math.round(item.lng * 250)}`;
    const idx = buckets.get(key) || 0;
    buckets.set(key, idx + 1);
    if (idx === 0) {
      return { item, lat: item.lat, lng: item.lng };
    }
    const angle = idx * 2.39996;
    const radius = 0.0022 * Math.sqrt(idx);
    return {
      item,
      lat: item.lat + Math.cos(angle) * radius,
      lng: item.lng + Math.sin(angle) * radius * 1.15,
    };
  });
}

export default function BasraLeafletMap({ listings, selectedId, onSelect }: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [30.5085, 47.81],
      zoom: 12,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    const ro = new ResizeObserver(() => {
      map.invalidateSize();
    });
    ro.observe(containerRef.current);

    return () => {
      ro.disconnect();
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    const dispersed = spreadOverlappingCoords(listings);

    dispersed.forEach(({ item, lat, lng }) => {
      const isSelected = item.id === selectedId;
      const shortPrice = formatPinPrice(item);

      const bg = isSelected
        ? '#0f172a'
        : item.is_vip
        ? 'linear-gradient(135deg,#f59e0b,#d97706)'
        : item.listing_type === 'sale'
        ? '#0284c7'
        : '#059669';
      const border = isSelected ? '#10b981' : item.is_vip ? '#fef3c7' : '#ffffff';
      const scale = isSelected ? 'scale(1.18)' : 'scale(1)';
      const badge = item.is_vip ? '★ ' : '';

      const icon = L.divIcon({
        className: 'custom-price-pin',
        html: `
          <div style="
            background:${bg};
            color:#ffffff;
            border:2px solid ${border};
            padding:4px 9px;
            border-radius:10px;
            font-weight:800;
            font-size:11.5px;
            white-space:nowrap;
            box-shadow:0 5px 15px rgba(0,0,0,0.28);
            transform:${scale};
            transition:transform 0.2s ease;
            display:inline-flex;
            align-items:center;
            gap:3px;
            font-family:sans-serif;
            direction:rtl;
          ">${badge}${shortPrice}</div>
        `,
        iconSize: [0, 0],
        iconAnchor: [34, 15],
      });

      const marker = L.marker([lat, lng], {
        icon,
        zIndexOffset: isSelected ? 1000 : item.is_vip ? 500 : 100,
      });

      marker.on('click', () => onSelect(item));
      marker.addTo(layer);
    });

    if (selectedId) {
      const target = dispersed.find((x) => x.item.id === selectedId);
      if (target) {
        map.flyTo([target.lat, target.lng], Math.max(map.getZoom(), 14), { duration: 0.55 });
      }
    }
  }, [listings, selectedId, onSelect]);

  const handleRecenter = () => {
    mapRef.current?.flyTo([30.5085, 47.81], 12, { duration: 0.6 });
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