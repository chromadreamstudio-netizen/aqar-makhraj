import { NextResponse } from 'next/server';

interface EstimateAiPayload {
  serviceType: string;
  serviceLabel: string;
  district: string;
  zoneKey: 'premium_center' | 'salty_humid' | 'zubair_west' | 'standard_basra';
  districtNote: string;
  quantity: number;
  unitLabel: string;
  scopeLabel: string;
  finishLabel: string;
  includeSolar: boolean;
  estimatedMinIqd: number;
  estimatedMaxIqd: number;
  estimatedRangeText: string;
  durationDays: string;
  userNotes?: string;
}

interface AiAdvice {
  areaInsight: string;
  contractorTrap: string;
  smartTip: string;
  qualifyingQuestion: string;
}

const GEMINI_MODELS = [
  'gemini-flash-lite-latest',
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
  'gemini-3.1-flash-lite',
];

function buildLocalFallback(p: EstimateAiPayload): AiAdvice {
  const areaByZone: Record<EstimateAiPayload['zoneKey'], string> = {
    salty_humid: `في منطقة (${p.district}) نسبة الأملاح والرطوبة الأرضية أعلى من غيرها بالبصرة، لذلك نجاح شغل (${p.serviceLabel}) يعتمد بالدرجة الأولى على استخدام مواد مقاومة للأملاح وعزل رطوبة مضبوط قبل الإنهاء.`,
    premium_center: `في (${p.district}) تكلفة التنفيذ تميل للارتفاع قليلاً بسبب ضوابط دخول سيارات المواد وأوقات العمل داخل الأحياء والمجمعات، لذا الاتفاق المسبق على النقل وتنظيف الأنقاض يوفر عليك مفاجآت كثيرة.`,
    zubair_west: `منطقة (${p.district}) قريبة من مقالع السبيس ومواد البناء، وهذا يعطيك ميزة سعرية واضحة بالمواد والنقل إذا تم شراء الكرستة بشكل منظم وبكميات مدروسة.`,
    standard_basra: `متوسط أسعار (${p.serviceLabel}) في (${p.district}) مستقر ضمن نطاق سوق البصرة الحالي بالدينار العراقي، والفرق الحقيقي بين المقاولين يكون في منشأ المواد وضمان التنفيذ وليس في السعر الإجمالي فقط.`,
  };

  const trapByService: Record<string, string> = {
    building:
      'أكبر فخ بالبناء والبتلو هو تقليل نسبة الإسمنت أو تسليح الأساس أو عدم حدل الدفن بالماء والحدالة بشكل كافٍ، وهذا يسبب هبوطاً وفطوراً بعد أول شتاء.',
    finishing:
      'أغلب الخسائر بالترميم تحصل عند الصبغ أو التطبيق فوق رطوبة غير معالَجة، أو استبدال أنابيب الصحيات وأسلاك الكهرباء بنوعيات تجارية داخل الجدار.',
    solar:
      'الفخ الشائع هو بيع بطاريات ليثيوم بسعة أقل من المكتوب أو ألواح غير مناسبة لحرارة البصرة الـ 52°، فتتراجع كفاءة المنظومة بأول صيف.',
    ac:
      'التركيز على سعر السبلت ونسيان نوعية أنابيب النحاس (يجب أن تكون نحاساً أصلياً بسمك مناسب مع عزل حراري قوي) يضاعف الأعطال بصيف البصرة.',
    kitchen:
      'بعض الورش تحسب المتر الطولي رخيصاً ثم ترفع السعر بالإكسسوارات والمفصلات، أو تستخدم ألواحاً لا تتحمل الرطوبة والحرارة داخل المطبخ.',
    waterproofing:
      'تركيب الإيزوكام على سطح غير نظيف أو بدون دهان أساس (برايمر) وميول صحيحة للمرازيب يجعل الماء يتسرّب تحت العزل خلال أشهر قليلة.',
  };

  const tipByService: Record<string, string> = {
    building:
      'اطلب جدول كميات مكتوباً يحدد نوع الإسمنت (مقاوم للأملاح للأسس)، سماكة الصب، ومنشأ الحديد قبل دفع أي دفعة مقدمة.',
    finishing:
      'افصل في العقد بين أجور العمل ومواصفات المواد (بالماركة والمنشأ) لتضمن نفس الجودة وتوفر 15% إلى 20%.',
    solar:
      'حدّد بدقة الأجهزة التي تشتغل معاً بوقت الذروة (خصوصاً السبالت الإنفرتر) حتى لا تدفع لنظام أكبر من حاجتك أو أضعف منها.',
    ac:
      'اختر سبالت إنفرتر تتحمل أجواء T3 الاستوائية لتقليل سحب الأمبير على المولدة أو الطاقة الشمسية.',
    kitchen:
      'ثبّت في العرض نوع المفصلات الهيدروليك وسمك الرخام أو الكوارتز ضمن سعر المتر الطولي من البداية بدون إضافات مخفية.',
    waterproofing:
      'تأكد من عزل حواف السطح (الستارة) ومناطق المرازيب بطبقة مضاعفة واختبار السطح بالماء قبل الاستلام.',
  };

  return {
    areaInsight: areaByZone[p.zoneKey] || areaByZone.standard_basra,
    contractorTrap:
      trapByService[p.serviceType] ||
      'الفخ الأكثر شيوعاً هو القبول بسعر مقطوع بدون تحديد منشأ المواد ومدة التنفيذ والضمان كتابةً.',
    smartTip:
      tipByService[p.serviceType] ||
      'تثبيت المواصفات وجدول الكميات كتابياً قبل المباشرة يمنع المبالغة بالسعر والمصاريف المخفية.',
    qualifyingQuestion:
      p.serviceType === 'building'
        ? 'هل الأرض جاهزة ولها خريطة هندسية حالياً أم تحتاج كشفاً ميدانياً أولاً، ومتى تنوي البدء؟'
        : 'متى ناوي تباشر بالشغل، وهل يمكنك إرسال صورة أو بصمة صوت سريعة للمكان لترتيب الكشف الميداني وتثبيت السعر الرسمي؟',
  };
}

function parseJsonSafe(rawText: string): Partial<AiAdvice> | null {
  const cleaned = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned) as Partial<AiAdvice>;
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1)) as Partial<AiAdvice>;
      } catch {
        return null;
      }
    }
    return null;
  }
}

export async function POST(req: Request) {
  let payload: EstimateAiPayload;
  try {
    payload = (await req.json()) as EstimateAiPayload;
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid payload' }, { status: 400 });
  }

  if (!payload?.serviceType || !payload?.district || !payload?.quantity) {
    return NextResponse.json({ ok: false, error: 'Missing required fields' }, { status: 400 });
  }

  const fallbackAdvice = buildLocalFallback(payload);
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();

  if (!apiKey) {
    return NextResponse.json({
      ok: true,
      source: 'local_engine',
      advice: fallbackAdvice,
    });
  }

  const safeNotes = String(payload.userNotes || '').trim().slice(0, 400);
  const rangeDisplay =
    payload.estimatedRangeText ||
    `${Number(payload.estimatedMinIqd || 0).toLocaleString('en-US')} إلى ${Number(
      payload.estimatedMaxIqd || 0
    ).toLocaleString('en-US')} دينار عراقي`;

  const prompt = [
    'أنت المستشار الهندسي الذكي في منصة «عقار مَخْرَج» بمدينة البصرة في العراق.',
    'مهمتك: تقديم تشخيص هندسي مختصر وواقعي باللهجة العراقية المهذبة والواثقة بناءً على المقايسة المحسوبة للعميل.',
    'قاعدة صارمة: ممنوع تماماً ذكر الدولار الأمريكي أو رمز $؛ أي إشارة مالية تكون بالدينار العراقي (د.ع) فقط، ولا تغيّر الأرقام المحسوبة.',
    '',
    'بيانات المشروع:',
    `- الخدمة: ${payload.serviceLabel} (${payload.serviceType})`,
    `- المنطقة بالبصرة: ${payload.district} (${payload.districtNote})`,
    `- الكمية/القياس: ${payload.quantity} ${payload.unitLabel}`,
    `- التفصيل: ${payload.scopeLabel} | المستوى: ${payload.finishLabel}`,
    `- طاقة شمسية مضافة: ${payload.includeSolar ? 'نعم' : 'لا'}`,
    `- النطاق التقديري التقريبي: ${rangeDisplay}`,
    `- المدة التنفيذية المتوقعة: ${payload.durationDays}`,
    safeNotes ? `- ملاحظة العميل الخاصة: ${safeNotes}` : '- ملاحظة العميل الخاصة: لا توجد',
    '',
    'أعد كائن JSON صالحاً فقط بهذه المفاتيح الأربعة (كل قيمة جملة أو جملتان قصيرتان ومحددتان جداً بدون مقدمات ولا رموز ماركداون):',
    '1. "areaInsight": تشخيص فني خاص بمنطقة العميل بالبصرة (التربة/الأملاح/الحرارة/النقل) وربطه بملاحظة العميل إن وُجدت.',
    '2. "contractorTrap": أكبر فخ يتلاعب به بعض المقاولين في هذا الشغل تحديداً بالبصرة.',
    '3. "smartTip": نصيحة هندسية عملية توفر على العميل 10%-20% بدون التنازل عن الجودة.',
    '4. "qualifyingQuestion": سؤال تأهيلي ذكي واحد يجهّز العميل للتواصل مع فريق المنصة لترتيب الكشف الميداني وتثبيت السعر الرسمي (دون ذكر معاينة مجانية أو 3 عروض).',
  ].join('\n');

  for (const model of GEMINI_MODELS) {
    try {
      const endpoint = `[https://generativelanguage.googleapis.com/v1beta/models/$](https://generativelanguage.googleapis.com/v1beta/models/$){model}:generateContent?key=${encodeURIComponent(
        apiKey
      )}`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.3,
            maxOutputTokens: 500,
          },
        }),
        signal: AbortSignal.timeout(11000),
      });

      if (!res.ok) continue;

      const json = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const parsed = parseJsonSafe(rawText);

      if (
        parsed?.areaInsight &&
        parsed?.contractorTrap &&
        parsed?.smartTip &&
        parsed?.qualifyingQuestion
      ) {
        return NextResponse.json({
          ok: true,
          source: 'gemini',
          model,
          advice: {
            areaInsight: String(parsed.areaInsight).trim(),
            contractorTrap: String(parsed.contractorTrap).trim(),
            smartTip: String(parsed.smartTip).trim(),
            qualifyingQuestion: String(parsed.qualifyingQuestion).trim(),
          },
        });
      }
    } catch {
      continue;
    }
  }

  return NextResponse.json({
    ok: true,
    source: 'local_engine',
    advice: fallbackAdvice,
  });
}