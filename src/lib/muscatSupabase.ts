import { createClient } from '@supabase/supabase-js';

export interface OmOffice {
  slug: string;
  name: string;
  district: string | null;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  instagram: string | null;
  plan: 'demo' | 'pro' | 'agency';
  is_active: boolean;
  demo_views: number;
}

export interface OmListing {
  id: string;
  office_slug: string;
  title: string;
  district: string;
  land_use: string | null;
  area_sqm: number | null;
  price_omr: number | null;
  plot_number: string | null;
  phase_block: string | null;
  northing: number | null;
  easting: number | null;
  lat: number;
  lng: number;
  polygon_json: [number, number][] | null;
  status: string;
  created_at: string;
}

export function getMuscatSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}
