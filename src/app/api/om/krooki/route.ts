import { checkOmRateLimit, getClientIp } from '@/lib/omRateLimit';
﻿import { NextResponse } from 'next/server';
import {
  utm40nToLatLng,
  computePolygonCenter,
  estimateOmanVillaBuild,
  type UtmPoint,
  type LatLngPoint,
} from '@/lib/muscatGeo';

export const maxDuration = 30;

interface KrookiParsed {
  plot_number?: string | null;
  phase_block?: string | null;
  district?: string | null;
  area_sqm?: number | null;
  land_use?: string | null;
  utm_points?: UtmPoint[];
}

async function parseKrookiWithGemini(imageBase64: string, mimeType: string): Promise<KrookiParsed> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('مفتاح GEMINI_API_KEY غير مضبوط على السيرفر.');
  }

  const prompt = `أنت خبير مسح أراض في سلطنة عمان. اقرأ صورة الرسم المساحي (الكروكي) المرفقة بدقة واستخرج البيانات التالية بصيغة JSON فقط بدون أي نص إضافي أو علامات markdown:
{
  "plot_number": "رقم القطعة أو null",
  "phase_block": "المربع أو المرحلة أو null",
  "district": "اسم المنطقة أو الولاية بالعربية مثل المعبيلة أو العامرات أو الخوض أو null",
  "area_sqm": رقم المساحة بالمتر المربع كعدد فقط أو null,
  "land_use": "نوع الاستعمال مثل سكني أو سكني تجاري أو null",
  "utm_points": [
    { "northing": 2614210.5, "easting": 613840.2 }
  ]
}
ملاحظة صارمة: في جدول الإحداثيات العماني الـ Northing يكون رقما من 7 خانات يبدأ عادة بـ 25 أو 26 والـ Easting يكون من 6 خانات يبدأ بـ 5 أو 6. استخرج جميع نقاط جدول الإحداثيات بالترتيب.`;

  const models = ['gemini-2.5-flash', 'gemini-2.0-flash'];
  let lastError = 'تعذر الاتصال بخدمة قراءة الكروكي.';

  for (const model of models) {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                { inline_data: { mime_type: mimeType || 'image/jpeg', data: imageBase64 } },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.1,
            responseMimeType: 'application/json',
          },
        }),
      }
    );

    if (!res.ok) {
      lastError = `Gemini (${model}) HTTP ${res.status}`;
      continue;
    }

    const data = await res.json();
    const rawText: string =
      data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    if (!rawText) continue;

    const cleaned = rawText.replace(/```json|```/gi, '').trim();
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (match) {
      return JSON.parse(match[0]) as KrookiParsed;
    }
  }

  throw new Error(lastError);
}

export async function POST(req: Request) {
  const __omIp = getClientIp(req);
  const __omLimit = checkOmRateLimit(`krooki:${__omIp}`, 10, 60 * 60 * 1000);
  if (!__omLimit.allowed) {
    return Response.json(
      { error: 'تم الوصول للحد المجاني المؤقت (10 تحويلات في الساعة). جرّب بعد قليل أو اشترك لفتح التحويل غير المحدود.' },
      { status: 429 }
    );
  }
  const __omLen = Number(req.headers.get('content-length') || '0');
  if (__omLen > 6 * 1024 * 1024) {
    return Response.json(
      { error: 'حجم الصورة كبير جداً. يرجى رفع صورة كروكي أقل من 6 ميجابايت.' },
      { status: 413 }
    );
  }
  try {
    const body = await req.json();
    let parsed: KrookiParsed = {};

    if (body?.imageBase64) {
      const cleanB64 = String(body.imageBase64).replace(/^data:[^;]+;base64,/, '');
      parsed = await parseKrookiWithGemini(cleanB64, body.mimeType || 'image/jpeg');
    } else if (Array.isArray(body?.points) && body.points.length > 0) {
      parsed = {
        plot_number: body.plot_number || null,
        phase_block: body.phase_block || null,
        district: body.district || 'مسقط',
        area_sqm: body.area_sqm ? Number(body.area_sqm) : null,
        land_use: body.land_use || 'سكني',
        utm_points: body.points.map((pt: { northing: number; easting: number }) => ({
          northing: Number(pt.northing),
          easting: Number(pt.easting),
        })),
      };
    } else {
      return NextResponse.json(
        { error: 'يرجى رفع صورة الكروكي أو إدخال إحداثيات Northing و Easting.' },
        { status: 400 }
      );
    }

    const validLatLng: LatLngPoint[] = [];
    const validUtm: UtmPoint[] = [];

    for (const pt of parsed.utm_points || []) {
      const n = Number(pt?.northing);
      const e = Number(pt?.easting);
      const converted = utm40nToLatLng(e, n);
      if (converted) {
        validLatLng.push(converted);
        validUtm.push({ northing: n, easting: e });
      }
    }

    if (!validLatLng.length) {
      return NextResponse.json(
        {
          error:
            'لم نتمكن من استخراج إحداثيات UTM صالحة لعمان من الصورة. جرب صورة أوضح لجدول الإحداثيات أو أدخل Northing و Easting يدويا.',
          parsed,
        },
        { status: 422 }
      );
    }

    const center = computePolygonCenter(validLatLng)!;
    const areaSqm = parsed.area_sqm ? Number(parsed.area_sqm) : null;
    const buildEstimate = estimateOmanVillaBuild(areaSqm);

    return NextResponse.json({
      ok: true,
      meta: {
        plot_number: parsed.plot_number || null,
        phase_block: parsed.phase_block || null,
        district: parsed.district || 'مسقط',
        area_sqm: areaSqm,
        land_use: parsed.land_use || 'سكني',
      },
      center,
      polygon: validLatLng.map((p) => [p.lat, p.lng]),
      utm_points: validUtm,
      google_maps_url: `https://www.google.com/maps?q=${center.lat},${center.lng}`,
      build_estimate: buildEstimate,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'حدث خطأ غير متوقع أثناء قراءة الكروكي.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
