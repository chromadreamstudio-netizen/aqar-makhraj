import { NextResponse } from 'next/server';
import { getMuscatAdminSupabase } from '@/lib/muscatAdminSupabase';

interface ManageRequest {
  action?: 'login' | 'add_listing' | 'archive_listing' | 'update_office';
  slug?: string;
  pin?: string;
  payload?: Record<string, unknown>;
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
    const slug = String(body.slug || '').trim().toLowerCase();
    const pin = String(body.pin || '').trim();
    const action = body.action || 'login';

    if (!slug || !pin) {
      return NextResponse.json(
        { error: 'يرجى إدخال معرّف المكتب ورمز الإدارة.' },
        { status: 400 }
      );
    }

    const { data: secretRow } = await sb
      .from('om_office_secrets')
      .select('manage_pin')
      .eq('office_slug', slug)
      .maybeSingle();

    if (!secretRow || secretRow.manage_pin !== pin) {
      return NextResponse.json(
        { error: 'معرّف المكتب أو رمز الإدارة غير صحيح.' },
        { status: 401 }
      );
    }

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
      return NextResponse.json({ ok: true, office, listings: listings || [] });
    }

    const payload = body.payload || {};

    if (action === 'add_listing') {
      const title = String(payload.title || '').trim();
      const district = String(payload.district || 'مسقط').trim();
      const lat = Number(payload.lat);
      const lng = Number(payload.lng);

      if (!title || !Number.isFinite(lat) || !Number.isFinite(lng)) {
        return NextResponse.json(
          { error: 'يرجى استخراج موقع الكروكي وكتابة عنوان العرض أولاً.' },
          { status: 400 }
        );
      }

      const { data: created, error } = await sb
        .from('om_listings')
        .insert({
          office_slug: slug,
          title,
          district,
          land_use: String(payload.land_use || 'سكني').trim(),
          area_sqm: payload.area_sqm ? Number(payload.area_sqm) : null,
          price_omr: payload.price_omr ? Number(payload.price_omr) : null,
          plot_number: payload.plot_number ? String(payload.plot_number).trim() : null,
          phase_block: payload.phase_block ? String(payload.phase_block).trim() : null,
          northing: payload.northing ? Number(payload.northing) : null,
          easting: payload.easting ? Number(payload.easting) : null,
          lat,
          lng,
          polygon_json: Array.isArray(payload.polygon) ? payload.polygon : null,
          status: 'active',
        })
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
        name: String(payload.name || '').trim() || undefined,
        district: String(payload.district || '').trim() || null,
        whatsapp: String(payload.whatsapp || '').trim() || null,
        phone: String(payload.phone || '').trim() || null,
        instagram: String(payload.instagram || '').trim() || null,
      };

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
