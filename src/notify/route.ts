import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const token = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;

    if (token && chatId) {
      const text = [
        `🔔 <b>طلب جديد من موقع عقار مَخْرَج (البصرة)</b>`,
        `━━━━━━━━━━━━━━━`,
        `<b>المسار:</b> ${body.category || 'عام'}`,
        `<b>التفاصيل:</b> ${body.summary || '-'}`,
        body.extra ? `<b>معلومات إضافية:</b> ${body.extra}` : '',
        `<b>رقم الواتساب:</b> <code>${body.phone || '-'}</code>`,
      ]
        .filter(Boolean)
        .join('\n');

      await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text,
          parse_mode: 'HTML',
        }),
      });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}