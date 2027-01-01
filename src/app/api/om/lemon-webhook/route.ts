import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { getMuscatAdminSupabase } from '@/lib/muscatAdminSupabase';

function verifySignature(rawBody: string, signatureHex: string, secret: string): boolean {
  if (!signatureHex || !/^[a-f0-9]+$/i.test(signatureHex)) return false;
  const expected = crypto.createHmac('sha256', secret).update(rawBody, 'utf8').digest('hex');
  const a = Buffer.from(expected, 'hex');
  const b = Buffer.from(signatureHex, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function buildOfficeSlug(nameOrEmail: string): string {
  const base = nameOrEmail
    .split('@')[0]
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 22);
  const rand = crypto.randomBytes(2).toString('hex');
  return `${base || 'om-office'}-${rand}`;
}

async function sendWelcomeEmail(toEmail: string, officeName: string, slug: string, pin: string, plan: string) {
  const resendKey = process.env.RESEND_API_KEY;
  if (!resendKey || !toEmail) return;

  const mapUrl = `https://aqarmakhraj.com/om/office/${slug}`;
  const manageUrl = 'https://aqarmakhraj.com/om/manage';

  await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${resendKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: 'Aqar Makhraj Oman <info@aqarmakhraj.com>',
      to: [toEmail],
      subject: `تم تفعيل خريطة مكتبك بنجاح — ${officeName}`,
      html: `
        <div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;max-width:600px;margin:auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;color:#0f172a;">
          <div style="background:#020617;padding:24px;color:#ffffff;">
            <div style="font-size:12px;color:#fbbf24;font-weight:bold;">عقار مخرج عُمان — تفعيل الاشتراك (${plan.toUpperCase()})</div>
            <h2 style="margin:8px 0 0;font-size:20px;">مرحباً بك في ${officeName}</h2>
          </div>
          <div style="padding:24px;line-height:1.8;font-size:15px;">
            <p>تم تفعيل اشتراكك بنجاح وأصبحت خريطة مكتبك ولوحة إضافة الكروكيات جاهزة للاستخدام فوراً:</p>
            <div style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:12px;padding:16px;margin:16px 0;">
              <div><strong>رابط خريطة مكتبك (لبايو إنستغرام):</strong><br/><a href="${mapUrl}" style="color:#059669;">${mapUrl}</a></div>
              <div style="margin-top:12px;"><strong>رابط لوحة إضافة الأراضي والكروكي:</strong><br/><a href="${manageUrl}" style="color:#059669;">${manageUrl}</a></div>
              <div style="margin-top:12px;"><strong>معرّف المكتب (Slug):</strong> <code>${slug}</code></div>
              <div style="margin-top:6px;"><strong>رمز الإدارة السري (PIN):</strong> <code style="font-size:18px;font-weight:bold;color:#059669;">${pin}</code></div>
            </div>
            <p style="font-size:13px;color:#475569;">احتفظ بهذا الإيميل ولأي مساعدة أو استيراد لعروضك الحالية راسلنا على info@aqarmakhraj.com.</p>
          </div>
        </div>
      `,
    }),
  }).catch(() => null);
}

async function notifyTelegram(text: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return;

  await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true }),
  }).catch(() => null);
}

export async function POST(req: Request) {
  try {
    const secret = process.env.LEMON_OM_WEBHOOK_SECRET;
    if (!secret) {
      return NextResponse.json({ error: 'Missing LEMON_OM_WEBHOOK_SECRET' }, { status: 500 });
    }

    const rawBody = await req.text();
    const signature = req.headers.get('x-signature') || '';
    if (!verifySignature(rawBody, signature, secret)) {
      return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 401 });
    }

    const sb = getMuscatAdminSupabase();
    if (!sb) {
      return NextResponse.json({ error: 'Missing SUPABASE_SERVICE_ROLE_KEY' }, { status: 500 });
    }

    const event = JSON.parse(rawBody) as {
      meta?: { event_name?: string; custom_data?: { office_slug?: string } };
      data?: {
        attributes?: {
          user_email?: string;
          user_name?: string;
          product_name?: string;
          variant_name?: string;
          status?: string;
        };
      };
    };

    const eventName = event.meta?.event_name || '';
    const customSlug = event.meta?.custom_data?.office_slug?.trim().toLowerCase() || '';
    const attrs = event.data?.attributes || {};
    const email = (attrs.user_email || '').trim().toLowerCase();
    const userName = (attrs.user_name || 'مكتب عقاري في مسقط').trim();
    const subStatus = attrs.status || 'active';
    const label = `${attrs.product_name || ''} ${attrs.variant_name || ''}`.toLowerCase();
    const plan: 'pro' | 'agency' = label.includes('agency') ? 'agency' : 'pro';

    // البحث عن المكتب عبر slug المرسل أو البريد الإلكتروني
    let existingSlug = '';
    if (customSlug) {
      const { data } = await sb.from('om_offices').select('slug').eq('slug', customSlug).maybeSingle();
      if (data?.slug) existingSlug = data.slug;
    }
    if (!existingSlug && email) {
      const { data } = await sb.from('om_offices').select('slug').ilike('email', email).maybeSingle();
      if (data?.slug) existingSlug = data.slug;
    }

    if (eventName === 'subscription_created' || eventName === 'subscription_updated') {
      const activePlan = subStatus === 'expired' ? 'demo' : plan;
      let targetSlug = existingSlug;

      if (targetSlug) {
        await sb
          .from('om_offices')
          .update({ plan: activePlan, is_active: true, lemon_status: subStatus, email: email || undefined })
          .eq('slug', targetSlug);
      } else {
        targetSlug = buildOfficeSlug(email || userName);
        await sb.from('om_offices').insert({
          slug: targetSlug,
          name: userName,
          district: 'مسقط',
          email: email || null,
          plan: activePlan,
          is_active: true,
          lemon_status: subStatus,
        });
      }

      // استخراج أو توليد رمز PIN للإدارة الذاتية
      const { data: existingPin } = await sb
        .from('om_office_secrets')
        .select('manage_pin')
        .eq('office_slug', targetSlug)
        .maybeSingle();

      const managePin = existingPin?.manage_pin || Array.from(crypto.randomBytes(12), (b) => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join('');
      if (!existingPin) {
        await sb.from('om_office_secrets').insert({ office_slug: targetSlug, manage_pin: managePin });
      }

      if (eventName === 'subscription_created') {
        await sendWelcomeEmail(email, userName, targetSlug, managePin, activePlan);
        await notifyTelegram(
          `اشتراك جديد في مسقط (Lemon Squeezy)!\nالمكتب: ${userName}\nالإيميل: ${email}\nالباقة: ${activePlan}\nرابط الخريطة: https://aqarmakhraj.com/om/office/${targetSlug}\nرمز الإدارة: ${managePin}`
        );
      }
    } else if (eventName === 'subscription_cancelled' || eventName === 'subscription_expired') {
      if (existingSlug) {
        await sb
          .from('om_offices')
          .update({
            lemon_status: subStatus,
            plan: eventName === 'subscription_expired' ? 'demo' : undefined,
          })
          .eq('slug', existingSlug);
      }
    }

    return NextResponse.json({ received: true, event: eventName });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Webhook error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
