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

export default function BasraLeafletMap({ listings, selectedId, onSelect }: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [30.5085, 47.8100],
      zoom: 12,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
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

    listings.forEach((item) => {
      const isSelected = item.id === selectedId;
      const shortPrice =
        item.currency === 'USD'
          ? `$${Number(item.price).toLocaleString()}`
          : Number(item.price) < 10000
          ? `${item.price}م د.ع`
          : `${Number(item.price).toLocaleString()}`;

      const bg = isSelected
        ? '#0f172a'
        : item.is_vip
        ? 'linear-gradient(135deg,#f59e0b,#d97706)'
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
            padding:5px 10px;
            border-radius:10px;
            font-weight:800;
            font-size:12px;
            white-space:nowrap;
            box-shadow:0 6px 18px rgba(0,0,0,0.28);
            transform:${scale};
            transition:transform 0.2s ease;
            display:inline-flex;
            align-items:center;
            gap:3px;
            font-family:sans-serif;
            direction:ltr;
          ">${badge}${shortPrice}</div>
        `,
        iconSize: [0, 0],
        iconAnchor: [35, 16],
      });

      const marker = L.marker([item.lat, item.lng], {
        icon,
        zIndexOffset: isSelected ? 1000 : item.is_vip ? 500 : 100,
      });

      marker.on('click', () => onSelect(item));
      marker.addTo(layer);
    });

    if (selectedId) {
      const target = listings.find((x) => x.id === selectedId);
      if (target) {
        map.flyTo([target.lat, target.lng], Math.max(map.getZoom(), 13), { duration: 0.6 });
      }
    }
  }, [listings, selectedId, onSelect]);

  return <div ref={containerRef} className="w-full h-full z-0" />;
}