'use client';

import { useEffect, useRef, useState } from 'react';
import 'leaflet/dist/leaflet.css';
import { MUSCAT_CENTER } from '@/lib/muscatGeo';

export interface MapPlotItem {
  id: string;
  title: string;
  district?: string | null;
  price_omr?: number | null;
  area_sqm?: number | null;
  plot_number?: string | null;
  lat: number;
  lng: number;
  polygon?: [number, number][] | null;
}

interface MuscatLeafletMapProps {
  plots: MapPlotItem[];
  selectedId?: string | null;
  onSelectPlot?: (id: string) => void;
  heightClass?: string;
}

export default function MuscatLeafletMap({
  plots,
  selectedId,
  onSelectPlot,
  heightClass = 'h-[420px]',
}: MuscatLeafletMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<import('leaflet').Map | null>(null);
  const layerGroupRef = useRef<import('leaflet').LayerGroup | null>(null);
  const satLayerRef = useRef<import('leaflet').TileLayer | null>(null);
  const streetLayerRef = useRef<import('leaflet').TileLayer | null>(null);
  const [tileMode, setTileMode] = useState<'satellite' | 'streets'>('satellite');
  const [mapReadyCount, setMapReadyCount] = useState(0);

  // تهيئة الخريطة مرة واحدة
  useEffect(() => {
    let cancelled = false;

    async function initMap() {
      if (!containerRef.current || mapRef.current) return;
      const L = (await import('leaflet')).default;
      if (cancelled || !containerRef.current) return;

      const map = L.map(containerRef.current, {
        center: MUSCAT_CENTER,
        zoom: 11,
        zoomControl: true,
      });

      const satellite = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        {
          attribution: 'Imagery  Esri',
          maxZoom: 19,
        }
      );

      const streets = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: ' OpenStreetMap',
        maxZoom: 19,
      });

      satellite.addTo(map);
      satLayerRef.current = satellite;
      streetLayerRef.current = streets;
      layerGroupRef.current = L.layerGroup().addTo(map);
      mapRef.current = map;
      setMapReadyCount((c) => c + 1);
    }

    initMap();

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // التبديل بين القمر الصناعي والشوارع
  useEffect(() => {
    const map = mapRef.current;
    const sat = satLayerRef.current;
    const street = streetLayerRef.current;
    if (!map || !sat || !street) return;

    if (tileMode === 'satellite') {
      if (map.hasLayer(street)) map.removeLayer(street);
      if (!map.hasLayer(sat)) sat.addTo(map);
    } else {
      if (map.hasLayer(sat)) map.removeLayer(sat);
      if (!map.hasLayer(street)) street.addTo(map);
    }
  }, [tileMode, mapReadyCount]);

  // رسم القطع والمضلعات
  useEffect(() => {
    let active = true;

    async function renderPlots() {
      const map = mapRef.current;
      const group = layerGroupRef.current;
      if (!map || !group) return;
      const L = (await import('leaflet')).default;
      if (!active) return;

      group.clearLayers();
      if (!plots.length) {
        map.setView(MUSCAT_CENTER, 11);
        return;
      }

      const bounds = L.latLngBounds([]);

      plots.forEach((plot) => {
        const isSelected = selectedId === plot.id;
        bounds.extend([plot.lat, plot.lng]);

        if (Array.isArray(plot.polygon) && plot.polygon.length >= 3) {
          plot.polygon.forEach((pt) => bounds.extend(pt));
          const poly = L.polygon(plot.polygon, {
            color: isSelected ? '#f59e0b' : '#10b981',
            weight: isSelected ? 3.5 : 2.5,
            fillColor: isSelected ? '#fbbf24' : '#34d399',
            fillOpacity: isSelected ? 0.45 : 0.3,
          }).addTo(group);

          if (onSelectPlot) {
            poly.on('click', () => onSelectPlot(plot.id));
          }
        }

        const priceLabel = plot.price_omr
          ? `${Number(plot.price_omr).toLocaleString('en-US')} ر.ع`
          : plot.plot_number
          ? `قطعة ${plot.plot_number}`
          : 'موقع الأرض';

        const icon = L.divIcon({
          className: 'om-price-pin',
          html: `<div style="background:${
            isSelected ? '#f59e0b' : '#059669'
          };color:${
            isSelected ? '#0f172a' : '#ffffff'
          };font-weight:900;font-size:11px;padding:4px 9px;border-radius:999px;border:2px solid #ffffff;box-shadow:0 4px 12px rgba(0,0,0,0.35);white-space:nowrap;transform:translate(-50%,-50%);">${priceLabel}</div>`,
          iconSize: [0, 0],
        });

        const marker = L.marker([plot.lat, plot.lng], { icon }).addTo(group);
        marker.bindTooltip(
          `<div style="direction:rtl;font-family:sans-serif;text-align:right"><strong>${plot.title}</strong>${
            plot.area_sqm ? `<br/>المساحة: ${plot.area_sqm} م` : ''
          }</div>`,
          { direction: 'top', offset: [0, -12] }
        );

        if (onSelectPlot) {
          marker.on('click', () => onSelectPlot(plot.id));
        }
      });

      const selectedPlot = plots.find((p) => p.id === selectedId);
      if (selectedPlot) {
        map.flyTo([selectedPlot.lat, selectedPlot.lng], 16, { duration: 0.7 });
      } else if (plots.length === 1) {
        map.setView([plots[0].lat, plots[0].lng], 17);
      } else if (bounds.isValid()) {
        map.fitBounds(bounds, { padding: [45, 45], maxZoom: 15 });
      }
    }

    renderPlots();
    return () => {
      active = false;
    };
  }, [plots, selectedId, onSelectPlot, mapReadyCount]);

  return (
    <div className={`relative w-full ${heightClass} rounded-2xl overflow-hidden border border-slate-200 shadow-inner bg-slate-900`}>
      <div ref={containerRef} className="w-full h-full z-0" />
      <div className="absolute top-3 left-3 z-[400] flex bg-slate-950/85 backdrop-blur-md p-1 rounded-xl border border-slate-700 shadow-lg">
        <button
          type="button"
          onClick={() => setTileMode('satellite')}
          className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition ${
            tileMode === 'satellite'
              ? 'bg-emerald-500 text-slate-950'
              : 'text-slate-300 hover:text-white'
          }`}
        >
           قمر صناعي
        </button>
        <button
          type="button"
          onClick={() => setTileMode('streets')}
          className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition ${
            tileMode === 'streets'
              ? 'bg-emerald-500 text-slate-950'
              : 'text-slate-300 hover:text-white'
          }`}
        >
           شوارع
        </button>
      </div>
    </div>
  );
}
