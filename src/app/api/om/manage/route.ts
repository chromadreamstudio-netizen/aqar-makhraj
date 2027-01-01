import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { getMuscatAdminSupabase } from '@/lib/muscatAdminSupabase';
import {
  clearRateFailures,
  getClientIp,
  isRateLimited,
  recordRateFailure,
} from '@/lib/omRateLimit';

interface ManageRequest {
  action?: 'login' | 'add_listing' | 'archive_listing' | 'update_office';
  slug?: string;
  pin?: string;
  payload?: Record<string, unknown>;
}

const DEMO_SANDBOX_SLUG = 'muscat-demo';
const MAX_FAILED_ATTEMPTS = 5;
const LOCK_WINDOW_MS = 15 * 60 * 1000;

function safePinEquals(inputPin: string, storedPin: string): boolean {
  const a = crypto.createHash('sha256').update(inputPin, 'utf8').digest();
  const b = crypto.createHash('sha256').update(storedPin, 'utf8').digest();
  return crypto.timingSafeEqual(a, b);
}

export async function POST(req: Request) {
  try {
    const sb = getMuscatAdminSupabase();
    if (!sb) {
      return NextResponse.json(
        { error: 'مفتاح SUPABASE_SERVICE_ROLE_KEY غير مضبوط على السيرفر.' },
        { status: 500 }
      );
    }

    const body = (await req.json()) as ManageRequest;
    const slug = String(body.slug || '').trim().toLowerCase().slice(0, 64);
    const pin = String(body.pin || '').trim().slice(0, 64);
    const action = body.action || 'login';

    if (!slug || !pin) {
      return NextResponse.json(
        { error: 'يرجى إدخال معرّف المكتب ورمز الإدارة.' },
        { status: 400 }
      );
    }

    const failKey = `manage-fail:${getClientIp(req)}:${slug}`;
    if (isRateLimited(failKey, MAX_FAILED_ATTEMPTS)) {
      return NextResponse.json(
        { error: 'تم إيقاف المحاولات مؤقتاً لسلامة الحساب. يرجى المحاولة بعد 15 دقيقة.' },
        { status: 429 }
      );
    }

    const { data: secretRow } = await sb
      .from('om_office_secrets')
      .select('manage_pin')
      .eq('office_slug', slug)
      .maybeSingle();

    if (!secretRow || !safePinEquals(pin, String(secretRow.manage_pin))) {
      recordRateFailure(failKey, LOCK_WINDOW_MS);
      return NextResponse.json(
        { error: 'معرّف المكتب أو رمز الإدارة غير صحيح.' },
        { status: 401 }
      );
    }

    clearRateFailures(failKey);

    if (action === 'login') {
      const [{ data: office }, { data: listings }] = await Promise.all([
        sb.from('om_offices').select('*').eq('slug', slug).maybeSingle(),
        sb
          .from('om_listings')
          .select('*')
          .eq('office_slug', slug)
          .eq('status', 'active')
          .order('created_at', { ascending: false }),
      ]);

      if (!office) {
        return NextResponse.json({ error: 'المكتب غير موجود.' }, { status: 404 });
      }
      return NextResponse.json({
        ok: true,
        demo_mode: slug === DEMO_SANDBOX_SLUG,
        office,
        listings: listings || [],
      });
    }

    const payload = body.payload || {};
    const isDemoSandbox = slug === DEMO_SANDBOX_SLUG;

    if (action === 'add_listing') {
      const title = String(payload.title || '').trim().slice(0, 140);
      const district = String(payload.district || 'مسقط').trim().slice(0, 60);
      const lat = Number(payload.lat);
      const lng = Number(payload.lng);

      if (!title || !Number.isFinite(lat) || !Number.isFinite(lng)) {
        return NextResponse.json(
          { error: 'يرجى استخراج موقع الكروكي وكتابة عنوان العرض أولاً.' },
          { status: 400 }
        );
      }

      const rowData = {
        office_slug: slug,
        title,
        district,
        land_use: String(payload.land_use || 'سكني').trim().slice(0, 40),
        area_sqm: payload.area_sqm ? Number(payload.area_sqm) : null,
        price_omr: payload.price_omr ? Number(payload.price_omr) : null,
        plot_number: payload.plot_number ? String(payload.plot_number).trim().slice(0, 40) : null,
        phase_block: payload.phase_block ? String(payload.phase_block).trim().slice(0, 60) : null,
        northing: payload.northing ? Number(payload.northing) : null,
        easting: payload.easting ? Number(payload.easting) : null,
        lat,
        lng,
        polygon_json: Array.isArray(payload.polygon) ? payload.polygon : null,
        status: 'active',
      };

      // حماية المكتب التجريبي من التخريب: محاكاة فورية بدون تعديل قاعدة البيانات
      if (isDemoSandbox) {
        return NextResponse.json({
          ok: true,
          demo_mode: true,
          listing: { id: `demo-${Date.now()}`, created_at: new Date().toISOString(), ...rowData },
        });
      }

      const { data: created, error } = await sb
        .from('om_listings')
        .insert(rowData)
        .select('*')
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      return NextResponse.json({ ok: true, listing: created });
    }

    if (action === 'archive_listing') {
      const listingId = String(payload.id || '').trim();
      if (!listingId) {
        return NextResponse.json({ error: 'معرّف العرض مفقود.' }, { status: 400 });
      }

      if (isDemoSandbox) {
        return NextResponse.json({ ok: true, demo_mode: true });
      }

      const { error } = await sb
        .from('om_listings')
        .update({ status: 'archived' })
        .eq('id', listingId)
        .eq('office_slug', slug);

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      return NextResponse.json({ ok: true });
    }

    if (action === 'update_office') {
      const updateData = {
        name: String(payload.name || '').trim().slice(0, 100) || undefined,
        district: String(payload.district || '').trim().slice(0, 60) || null,
        whatsapp: String(payload.whatsapp || '').trim().slice(0, 30) || null,
        phone: String(payload.phone || '').trim().slice(0, 30) || null,
        instagram: String(payload.instagram || '').trim().slice(0, 60) || null,
      };

      if (isDemoSandbox) {
        const { data: current } = await sb
          .from('om_offices')
          .select('*')
          .eq('slug', slug)
          .maybeSingle();
        return NextResponse.json({
          ok: true,
          demo_mode: true,
          office: { ...(current || {}), ...updateData },
        });
      }

      const { data: updated, error } = await sb
        .from('om_offices')
        .update(updateData)
        .eq('slug', slug)
        .select('*')
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      return NextResponse.json({ ok: true, office: updated });
    }

    return NextResponse.json({ error: 'عملية غير مدعومة.' }, { status: 400 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'حدث خطأ غير متوقع.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
