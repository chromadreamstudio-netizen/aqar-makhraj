'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import Navbar from '../../components/Navbar';
import { supabase } from '../../lib/supabase';
import {
  ADMIN_WHATSAPP,
  BASRA_DISTRICTS,
  USD_TO_IQD_MARKET,
  notifyLead,
} from '../../lib/basraData';

type ServiceId =
  | 'finishing'
  | 'building'
  | 'solar'
  | 'ac'
  | 'kitchen'
  | 'waterproofing';

type ZoneKey =
  | 'premium_center'
  | 'salty_humid'
  | 'zubair_west'
  | 'standard_basra';

interface DistrictProfile {
  zoneKey: ZoneKey;
  factor: number;
  badge: string;
  engineeringNote: string;
}

interface EstimateBreakdown {
  minUsd: number;
  maxUsd: number;
  materialsMin: number;
  materialsMax: number;
  laborMin: number;
  laborMax: number;
  contingencyMin: number;
  contingencyMax: number;
  durationDays: string;
  unitLabel: string;
  scopeLabel: string;
  finishLabel: string;
  districtProfile: DistrictProfile;
}

interface AiAdvice {
  areaInsight: string;
  contractorTrap: string;
  smartTip: string;
  qualifyingQuestion: string;
}

const SERVICE_TYPES: Array<{
  id: ServiceId;
  label: string;
  icon: string;
  desc: string;
  defaultQty: string;
}> = [
  {
    id: 'finishing',
    label: 'ترميم وتأهيل بيت / شقة',
    icon: '🏗️',
    desc: 'صبغ، سيراميك، سقوف ثانوية، صحيات وتجديد شامل',
    defaultQty: '150',
  },
  {
    id: 'building',
    label: 'بناء هيكل / بتلو / محلات',
    icon: '🧱',
    desc: 'إعداد أرض وبتلو، بناء بلوك طابق أو طابقين، أو محلات',
    defaultQty: '150',
  },
  {
    id: 'solar',
    label: 'منظومة طاقة شمسية',
    icon: '☀️',
    desc: 'ألواح + إنفرتر + بطاريات ليثيوم لكهرباء 24 ساعة',
    defaultQty: '15',
  },
  {
    id: 'ac',
    label: 'سبالت وتبريد مركزي',
    icon: '❄️',
    desc: 'تأسيس وتجهيز سبالت وتبريد لصيف البصرة الـ 52°',
    defaultQty: '4',
  },
  {
    id: 'kitchen',
    label: 'مطابخ حديثة وشبابيك PVC',
    icon: '🪟',
    desc: 'تفصيل مطابخ عصرية وشبابيك PVC عازلة للحر والغبار',
    defaultQty: '8',
  },
  {
    id: 'waterproofing',
    label: 'عزل سطوح (إيزوكام وشتايكر)',
    icon: '🛡️',
    desc: 'إيزوكام / شتايكر / فوم ضد الحر والرطوبة والمطر',
    defaultQty: '150',
  },
];

const ALL_BASRA_AREAS = Array.from(
  new Set([
    ...BASRA_DISTRICTS.map((d) => d.name),
    'التحسينية',
    'النجيبية',
    'مناوي باشا',
    'مناوي لجم',
    'كوت الحجاج',
    'حي الخضراء',
    'المعقل',
    'القبلة',
    'حي الحسين',
    'كرمة علي',
    'الهارثة',
    'أم قصر',
    'الفاو',
    'القرنة',
    'منطقة أخرى بالبصرة',
  ])
);

const DEFAULT_DISTRICT =
  BASRA_DISTRICTS[6]?.name || BASRA_DISTRICTS[0]?.name || 'الجزائر';

function getDistrictProfile(districtName: string): DistrictProfile {
  const n = districtName || '';
  if (
    n.includes('مجمع') ||
    n.includes('مدينة عين') ||
    n.includes('الجزائر') ||
    n.includes('العشار') ||
    n.includes('البراضعية') ||
    n.includes('الطويسة') ||
    n.includes('الحكيمية') ||
    n.includes('مناوي باشا')
  ) {
    return {
      zoneKey: 'premium_center',
      factor: 1.06,
      badge: 'معامل المركز والمجمعات (+6%)',
      engineeringNote: 'ضوابط دخول المواد والأجور أعلى قليلاً بالمركز والمجمعات',
    };
  }
  if (
    n.includes('شط العرب') ||
    n.includes('التنومة') ||
    n.includes('أبي الخصيب') ||
    n.includes('حمدان') ||
    n.includes('الفاو') ||
    n.includes('أم قصر')
  ) {
    return {
      zoneKey: 'salty_humid',
      factor: 1.04,
      badge: 'معامل الرطوبة والأملاح (+4%)',
      engineeringNote: 'تربة عالية الرطوبة والأملاح — يُنصح بإسمنت مقاوم وعزل مضبوط',
    };
  }
  if (n.includes('الزبير') || n.includes('القرنة')) {
    return {
      zoneKey: 'zubair_west',
      factor: 0.94,
      badge: 'معامل الزبير والأقضية (-6%)',
      engineeringNote: 'قرب مقالع السبيس ومواد البناء يخفض كلفة النقل والعمل',
    };
  }
  return {
    zoneKey: 'standard_basra',
    factor: 1.0,
    badge: 'متوسط سوق البصرة القياسي',
    engineeringNote: 'تسعير قياسي حسب متوسط أسعار المواد والخلفات داخل البصرة',
  };
}

function normalizeIraqiPhone(raw: string): string {
  const arabicDigits = '٠١٢٣٤٥٦٧٨٩';
  const persianDigits = '۰۱۲۳۴۵۶۷۸۹';
  let cleaned = raw
    .split('')
    .map((ch) => {
      const arIdx = arabicDigits.indexOf(ch);
      if (arIdx !== -1) return String(arIdx);
      const faIdx = persianDigits.indexOf(ch);
      if (faIdx !== -1) return String(faIdx);
      return ch;
    })
    .join('')
    .replace(/[^\d]/g, '');

  if (cleaned.startsWith('00964')) cleaned = cleaned.slice(2);
  if (cleaned.startsWith('07') && cleaned.length === 11) {
    cleaned = `964${cleaned.slice(1)}`;
  } else if (cleaned.startsWith('7') && cleaned.length === 10) {
    cleaned = `964${cleaned}`;
  }
  return cleaned;
}

function formatIqdFromUsd(usdAmount: number): string {
  const iqd = Math.round(usdAmount * (USD_TO_IQD_MARKET || 1500));
  if (iqd >= 1_000_000) {
    const millions = iqd / 1_000_000;
    return `${millions.toFixed(millions >= 10 || millions % 1 === 0 ? 0 : 1)} مليون`;
  }
  return `${Math.round(iqd / 1000).toLocaleString('en-US')} ألف`;
}

function trackMetaEvent(
  eventName: string,
  params?: Record<string, string | number>
) {
  if (typeof window === 'undefined') return;
  const fbq = (window as unknown as { fbq?: (...args: unknown[]) => void }).fbq;
  if (typeof fbq === 'function') {
    fbq('track', eventName, params || {});
  }
}

export default function ServicesPage() {
  const calculatorRef = useRef<HTMLDivElement>(null);

  const [step, setStep] = useState<1 | 2>(1);
  const [serviceType, setServiceType] = useState<ServiceId>('finishing');
  const [district, setDistrict] = useState(DEFAULT_DISTRICT);

  // قياس حقيقي متغير حسب الخدمة
  const [quantity, setQuantity] = useState('150');
  const [floors, setFloors] = useState('1');
  const [currentCondition, setCurrentCondition] = useState('old');
  const [buildScope, setBuildScope] = useState('structure_2');
  const [landLevel, setLandLevel] = useState('normal');
  const [acTonnage, setAcTonnage] = useState('2ton');
  const [waterproofType, setWaterproofType] = useState('isogam_double');
  const [desiredFinish, setDesiredFinish] = useState('deluxe');
  const [includeSolar, setIncludeSolar] = useState(false);

  // ملاحظة العميل في الخطوة 1 ليحللها وكيل الذكاء الاصطناعي
  const [projectDetails, setProjectDetails] = useState('');

  // نتائج الحاسبة الهجينة + وكيل Gemini
  const [breakdown, setBreakdown] = useState<EstimateBreakdown | null>(null);
  const [aiAdvice, setAiAdvice] = useState<AiAdvice | null>(null);
  const [aiSource, setAiSource] = useState<'gemini' | 'local_engine' | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  // بيانات التسليم لحسين
  const [phone, setPhone] = useState('');
  const [extraAnswer, setExtraAnswer] = useState('');
  const [websiteTrap, setWebsiteTrap] = useState('');
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const cleanAdminWa = normalizeIraqiPhone(
    String(ADMIN_WHATSAPP || '9647726394755')
  );

  const handleSelectService = (id: ServiceId) => {
    setServiceType(id);
    setFormError('');
    const found = SERVICE_TYPES.find((s) => s.id === id);
    if (found) setQuantity(found.defaultQty);
  };

  const calculateEstimate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const qty = Number(quantity) || 0;
    const districtProfile = getDistrictProfile(district);

    // التحقق من نطاق القياس حسب الخدمة
    if (serviceType === 'finishing' || serviceType === 'building' || serviceType === 'waterproofing') {
      if (qty < 20 || qty > 5000) {
        setFormError('يرجى إدخال مساحة صحيحة بين 20 و 5000 متر مربع.');
        return;
      }
    } else if (serviceType === 'solar') {
      if (qty < 5 || qty > 60) {
        setFormError('يرجى اختيار قدرة منظومة صحيحة بين 5 و 60 أمبير.');
        return;
      }
    } else if (serviceType === 'ac') {
      if (qty < 1 || qty > 30) {
        setFormError('يرجى إدخال عدد أجهزة سبلت صحيح بين 1 و 30.');
        return;
      }
    } else if (serviceType === 'kitchen') {
      if (qty < 2 || qty > 60) {
        setFormError('يرجى إدخال عدد أمتار طولية صحيح بين 2 و 60 متراً.');
        return;
      }
    }

    let baseMin = 0;
    let baseMax = 0;
    let matShare = 0.62;
    let laborShare = 0.28;
    let durationDays = '15 - 25 يوم';
    let unitLabel = 'م²';
    let scopeLabel = '';
    const finishLabel =
      desiredFinish === 'commercial'
        ? 'اقتصادي'
        : desiredFinish === 'deluxe'
        ? 'درجة أولى'
        : 'VIP فاخر';

    const floorNum = Math.max(1, Number(floors) || 1);

    if (serviceType === 'finishing') {
      const effectiveArea = qty * floorNum;
      let rate = 120;
      if (currentCondition === 'skeleton') {
        rate = desiredFinish === 'commercial' ? 95 : desiredFinish === 'deluxe' ? 155 : 230;
        scopeLabel = `ترميم وتسليم مفتاح من الهيكل (${floorNum === 1 ? 'طابق واحد' : `${floorNum} طوابق`})`;
        durationDays = effectiveArea > 220 ? '45 - 75 يوم' : '30 - 50 يوم';
      } else if (currentCondition === 'old') {
        rate = desiredFinish === 'commercial' ? 115 : desiredFinish === 'deluxe' ? 175 : 255;
        scopeLabel = `ترميم وتجديد شامل (${floorNum === 1 ? 'طابق واحد' : `${floorNum} طوابق`})`;
        durationDays = effectiveArea > 220 ? '40 - 65 يوم' : '25 - 45 يوم';
      } else {
        rate = desiredFinish === 'commercial' ? 50 : desiredFinish === 'deluxe' ? 85 : 135;
        scopeLabel = `ترميم جزئي (${floorNum === 1 ? 'طابق واحد' : `${floorNum} طوابق`})`;
        durationDays = '10 - 20 يوم';
      }
      baseMin = effectiveArea * rate * 0.88;
      baseMax = effectiveArea * rate * 1.12;
      if (includeSolar) {
        baseMin += 3200;
        baseMax += 4400;
      }
      matShare = 0.58;
      laborShare = 0.32;
      unitLabel = floorNum > 1 ? `م² × ${floorNum} طوابق` : 'م²';
    } else if (serviceType === 'building') {
      const landFactor = landLevel === 'low' ? 1.12 : 1.0;
      if (buildScope === 'betlo') {
        baseMin = qty * 58 * landFactor;
        baseMax = qty * 95 * landFactor;
        scopeLabel =
          landLevel === 'low'
            ? 'إعداد أرض منخفضة + دفن وحدل وبتلو يتحمل طابقين'
            : 'إعداد أرض ودفن وحدل وبتلو يتحمل طابقين';
        durationDays = '12 - 20 يوم';
        matShare = 0.65;
        laborShare = 0.25;
      } else if (buildScope === 'structure_1') {
        baseMin = qty * 230 * landFactor;
        baseMax = qty * 310 * landFactor;
        scopeLabel = 'بناء هيكل أسود طابق واحد (كرستة وعمل)';
        durationDays = '45 - 65 يوم';
        matShare = 0.66;
        laborShare = 0.24;
      } else if (buildScope === 'structure_2') {
        baseMin = qty * 265 * landFactor;
        baseMax = qty * 355 * landFactor;
        scopeLabel = 'بناء هيكل طابق واحد بأساس يتحمل طابقين';
        durationDays = '50 - 75 يوم';
        matShare = 0.66;
        laborShare = 0.24;
      } else {
        baseMin = qty * 260 * landFactor;
        baseMax = qty * 385 * landFactor;
        scopeLabel = 'بناء محلات تجارية (هيكل وأساس)';
        durationDays = '40 - 65 يوم';
        matShare = 0.64;
        laborShare = 0.26;
      }
      unitLabel = 'م²';
    } else if (serviceType === 'solar') {
      // تسعير واقعي بالأمبير في البصرة (بطاريات ليثيوم + إنفرتر هجين + ألواح)
      const perAmpMin = qty <= 10 ? 250 : qty <= 20 ? 225 : 205;
      const perAmpMax = qty <= 10 ? 330 : qty <= 20 ? 295 : 270;
      baseMin = qty * perAmpMin;
      baseMax = qty * perAmpMax;
      unitLabel = 'أمبير';
      scopeLabel = `منظومة طاقة شمسية ${qty} أمبير مع بطاريات ليثيوم`;
      durationDays = '2 - 4 أيام';
      matShare = 0.78;
      laborShare = 0.14;
    } else if (serviceType === 'ac') {
      const unitPrices: Record<string, [number, number, string]> = {
        '1.5ton': [420, 580, 'سبالت 1.5 طن إنفرتر T3'],
        '2ton': [530, 740, 'سبالت 2 طن إنفرتر T3'],
        '3ton': [780, 1080, 'سبالت 3 طن كنتوري/إنفرتر'],
        duct: [1150, 1650, 'تبريد مخفي / دكت مركزي'],
      };
      const [uMin, uMax, uLabel] = unitPrices[acTonnage] || unitPrices['2ton'];
      baseMin = qty * uMin;
      baseMax = qty * uMax;
      unitLabel = 'جهاز';
      scopeLabel = `${qty} × ${uLabel} (تجهيز وتأسيس نحاس)`;
      durationDays = qty <= 4 ? '1 - 3 أيام' : '4 - 7 أيام';
      matShare = 0.76;
      laborShare = 0.16;
    } else if (serviceType === 'kitchen') {
      const perMeter =
        desiredFinish === 'commercial'
          ? [180, 240]
          : desiredFinish === 'deluxe'
          ? [270, 360]
          : [400, 560];
      baseMin = qty * perMeter[0];
      baseMax = qty * perMeter[1];
      unitLabel = 'متر طولي';
      scopeLabel = `تفصيل مطابخ حديثة / شبابيك PVC (${finishLabel})`;
      durationDays = '12 - 20 يوم';
      matShare = 0.65;
      laborShare = 0.25;
    } else {
      const rates: Record<string, [number, number, string]> = {
        isogam_single: [9, 14, 'إيزوكام طبقة واحدة مع برايمر'],
        isogam_double: [14, 21, 'إيزوكام طبقتين مضاعف ضد الرطوبة'],
        foam_shtayger: [19, 28, 'عزل حراري ومائي (فوم / شتايكر)'],
      };
      const [rMin, rMax, rLabel] = rates[waterproofType] || rates.isogam_double;
      baseMin = qty * rMin;
      baseMax = qty * rMax;
      unitLabel = 'م² سطح';
      scopeLabel = rLabel;
      durationDays = '2 - 4 أيام';
      matShare = 0.64;
      laborShare = 0.26;
    }

    // تطبيق معامل منطقة البصرة الحقيقي
    const finalMin = Math.round(baseMin * districtProfile.factor);
    const finalMax = Math.round(baseMax * districtProfile.factor);
    const contShare = Math.max(0.08, 1 - matShare - laborShare);

    const nextBreakdown: EstimateBreakdown = {
      minUsd: finalMin,
      maxUsd: finalMax,
      materialsMin: Math.round(finalMin * matShare),
      materialsMax: Math.round(finalMax * matShare),
      laborMin: Math.round(finalMin * laborShare),
      laborMax: Math.round(finalMax * laborShare),
      contingencyMin: Math.round(finalMin * contShare),
      contingencyMax: Math.round(finalMax * contShare),
      durationDays,
      unitLabel,
      scopeLabel,
      finishLabel,
      districtProfile,
    };

    setBreakdown(nextBreakdown);
    setAiAdvice(null);
    setAiSource(null);
    setAiLoading(true);
    setIsSuccess(false);
    setStep(2);

    trackMetaEvent('ViewContent', {
      content_name: `hybrid_calc_${serviceType}`,
      district,
      value: finalMin,
      currency: 'USD',
    });

    setTimeout(() => {
      calculatorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);

    // استدعاء وكيل Gemini الهندسي في الخلفية فوراً
    const svcLabel =
      SERVICE_TYPES.find((s) => s.id === serviceType)?.label || serviceType;

    try {
      const res = await fetch('/api/estimate-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serviceType,
          serviceLabel: svcLabel,
          district,
          zoneKey: districtProfile.zoneKey,
          districtNote: districtProfile.engineeringNote,
          quantity: qty,
          unitLabel,
          scopeLabel,
          finishLabel,
          includeSolar: serviceType === 'solar' ? true : includeSolar,
          estimatedMinUsd: finalMin,
          estimatedMaxUsd: finalMax,
          durationDays,
          userNotes: projectDetails.trim(),
        }),
      });

      if (res.ok) {
        const data = (await res.json()) as {
          ok?: boolean;
          source?: 'gemini' | 'local_engine';
          advice?: AiAdvice;
        };
        if (data.ok && data.advice) {
          setAiAdvice(data.advice);
          setAiSource(data.source || 'local_engine');
        }
      }
    } catch {
      // في حال انقطاع الشبكة، تبقى المقايسة الهندسية كاملة ويعمل التحويل للواتساب بسلاسة
    } finally {
      setAiLoading(false);
    }
  };

  const selectedServiceLabel =
    SERVICE_TYPES.find((s) => s.id === serviceType)?.label || 'ترميم وتسليم مفتاح وترميم';

  const buildProjectCardWaUrl = (customerPhone?: string) => {
    if (!breakdown) return `https://wa.me/${cleanAdminWa}`;
    const lines = [
      'السلام عليكم أستاذ حسين (فريق عقار مَخْرَج بالبصرة) 👋',
      'استخدمت الحاسبة الهندسية الذكية بالموقع وأريد 3 عروض أسعار واضحة ومجانية لهذا المشروع:',
      '━━━━━━━━━━━━━━━',
      `🛠️ الخدمة: ${selectedServiceLabel}`,
      `📍 المنطقة: ${district}`,
      `📐 القياس والتفصيل: ${quantity} ${breakdown.unitLabel} — ${breakdown.scopeLabel}`,
      `💰 المقايسة التقديرية: $${breakdown.minUsd.toLocaleString('en-US')} إلى $${breakdown.maxUsd.toLocaleString('en-US')} (تقريباً ${formatIqdFromUsd(breakdown.minUsd)} - ${formatIqdFromUsd(breakdown.maxUsd)} د.ع)`,
      `⏱️ المدة المتوقعة: ${breakdown.durationDays}`,
    ];
    if (projectDetails.trim()) {
      lines.push(`📝 تفاصيل المكان: ${projectDetails.trim()}`);
    }
    if (extraAnswer.trim()) {
      lines.push(`💬 إجابتي/موعد التنفيذ: ${extraAnswer.trim()}`);
    }
    if (customerPhone) {
      lines.push(`📱 رقمي المسجّل: ${customerPhone}`);
    }
    lines.push('━━━━━━━━━━━━━━━');
    lines.push('بانتظار ترتيب العروض الثلاثة من الشركات المعتمدة 👍');

    return `https://wa.me/${cleanAdminWa}?text=${encodeURIComponent(lines.join('\n'))}`;
  };

  const handleSubmitLead = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!breakdown) return;

    if (websiteTrap.trim()) {
      setIsSuccess(true);
      return;
    }

    const normalizedPhone = normalizeIraqiPhone(phone);
    if (normalizedPhone.length < 10 || normalizedPhone.length > 15) {
      setFormError('يرجى إدخال رقم واتساب عراقي صحيح (مثال: 077xxxxxxxx).');
      return;
    }

    setIsSubmitting(true);

    const combinedNotes = [
      `القياس: ${quantity} ${breakdown.unitLabel}`,
      `التفصيل: ${breakdown.scopeLabel}`,
      `المدة: ${breakdown.durationDays}`,
      projectDetails.trim() ? `وصف العميل: ${projectDetails.trim()}` : '',
      extraAnswer.trim() ? `إجابة التأهيل: ${extraAnswer.trim()}` : '',
    ]
      .filter(Boolean)
      .join(' | ');

    const effectiveCondition =
      serviceType === 'building'
        ? `${buildScope}_${landLevel}`
        : serviceType === 'ac'
        ? acTonnage
        : serviceType === 'waterproofing'
        ? waterproofType
        : serviceType === 'solar'
        ? `${quantity}_amp`
        : `${currentCondition}_${floors}f`;

    const { error } = await supabase.from('service_requests').insert([
      {
        service_type: serviceType,
        district,
        area_sqm: Number(quantity) || 0,
        current_condition: effectiveCondition,
        finish_level: desiredFinish,
        include_solar: serviceType === 'solar' ? true : includeSolar,
        estimated_min_usd: breakdown.minUsd,
        estimated_max_usd: breakdown.maxUsd,
        notes: combinedNotes.slice(0, 600),
        phone_number: normalizedPhone,
        status: 'new',
      },
    ]);

    if (!error) {
      trackMetaEvent('Lead', {
        content_name: selectedServiceLabel,
        district,
        value: breakdown.minUsd,
        currency: 'USD',
      });

      await notifyLead({
        category: extraAnswer.includes('للمستقبل فقط') ? `\u{1F50D} [استفسار مستقبلي] حاسبة \u2014 ${selectedServiceLabel}` : `\u{1F525} [زبون جاد 15 ألف] حاسبة \u2014 ${selectedServiceLabel}`,
        summary: `المنطقة: ${district} | القياس: ${quantity} ${breakdown.unitLabel} | التقدير: $${breakdown.minUsd.toLocaleString()} - $${breakdown.maxUsd.toLocaleString()}`,
        extra: combinedNotes.slice(0, 350),
        phone: normalizedPhone,
      });
    }

    setIsSubmitting(false);
    if (error) {
      setFormError('حدث خطأ مؤقت أثناء الحفظ، يمكنك مراسلة حسين بالبطاقة الجاهزة مباشرة أدناه.');
    } else {
      setIsSuccess(true);
    }
  };

  const waQuickVoiceUrl = `https://wa.me/${cleanAdminWa}?text=${encodeURIComponent(
    `السلام عليكم فريق عقار مَخْرَج، أريد 3 عروض أسعار لمشروع (${selectedServiceLabel}) في البصرة - ${district}، راح أدزلكم التفاصيل ببصمة صوتية:`
  )}`;

  const qtyMeta = (() => {
    switch (serviceType) {
      case 'solar':
        return { label: '3. القدرة المطلوبة (أمبير)', placeholder: '15', min: 5, max: 60 };
      case 'ac':
        return { label: '3. عدد أجهزة السبلت', placeholder: '4', min: 1, max: 30 };
      case 'kitchen':
        return { label: '3. طول المطبخ / الشبابيك (متر طولي)', placeholder: '8', min: 2, max: 60 };
      case 'waterproofing':
        return { label: '3. مساحة السطح (م²)', placeholder: '150', min: 20, max: 5000 };
      default:
        return { label: '3. مساحة الأرض أو الطابق (م²)', placeholder: '150', min: 20, max: 5000 };
    }
  })();

  return (
    <main className="min-h-screen bg-slate-950 text-white font-sans overflow-x-hidden" dir="rtl">
      <Navbar/>

      <section className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-6 sm:py-10 lg:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
          {/* العمود الأيمن: الوعد والقيمة الحقيقية للعميل */}
          <div className="lg:col-span-5 space-y-4 sm:space-y-5">
            <span className="inline-block bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 font-extrabold px-3.5 py-1.5 rounded-full text-xs">
              🤖 حاسبة البصرة الهندسية + مستشار ذكاء اصطناعي — مجاناً 100%
            </span>
            <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black leading-tight">
              اعرف المقايسة العادلة لمنطقتك بالبصرة..{' '}
              <span className="text-emerald-400">قبل ما تحچي ويه أي مقاول!</span>
            </h1>
            <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
              أدخل تفاصيل مشروعك واحصل فوراً على <strong className="text-white">مقايسة مفصّلة</strong> (المواد + العمل + المدة) حسب منطقتك بالبصرة، مع <strong className="text-white">تشخيص هندسي ذكي</strong> يكشف لك فخاخ التنفيذ — وبعدها إذا رغبت، يرتّب لك فريقنا <strong className="text-emerald-300">عروض تنافسية (حتى 3 عروض)</strong> مجاناً وبـ 0% عمولة عليك.
            </p>

            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-2.5">
              <div className="text-xs font-black text-amber-400">ماذا تحصل عليه خلال 15 ثانية؟</div>
              <div className="space-y-2 text-xs sm:text-sm text-slate-300">
                <div className="flex items-start gap-2.5">
                  <span className="bg-emerald-500/20 text-emerald-300 font-black px-2 py-0.5 rounded-md text-xs">1</span>
                  <span>مقايسة مقسّمة (الكرستة، أجور العمل، النقل والهدر، وعدد الأيام) وفق معامل منطقتك.</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <span className="bg-emerald-500/20 text-emerald-300 font-black px-2 py-0.5 rounded-md text-xs">2</span>
                  <span>تحليل من المستشار الهندسي الذكي ينبّهك لطبيعة تربة/أجواء منطقتك وأفخاخ المقاولين.</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <span className="bg-emerald-500/20 text-emerald-300 font-black px-2 py-0.5 rounded-md text-xs">3</span>
                  <span>بطاقة مشروع جاهزة للتحويل إلى واتساب حسين لجمع 3 عروض مكتوبة من شركات معتمدة.</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-slate-900 border border-slate-800 p-3.5 sm:p-4 rounded-2xl">
                <div className="text-xl sm:text-2xl mb-1">🛡️</div>
                <h3 className="font-bold text-xs sm:text-sm mb-1">شركات ومقاولون مدققون</h3>
                <p className="text-[11px] sm:text-xs text-slate-400 leading-relaxed">
                  نتعامل ويه جهات لها شغل فعلي ومعروف بالبصرة.
                </p>
              </div>
              <div className="bg-slate-900 border border-slate-800 p-3.5 sm:p-4 rounded-2xl">
                <div className="text-xl sm:text-2xl mb-1">🔒</div>
                <h3 className="font-bold text-xs sm:text-sm mb-1">خصوصية كاملة لرقمك</h3>
                <p className="text-[11px] sm:text-xs text-slate-400 leading-relaxed">
                  لا مكالمات عشوائية — رقمك محفوظ ويُنسّق عبر فريقنا فقط.
                </p>
              </div>
            </div>
          </div>

          {/* العمود الأيسر: الحاسبة الهجينة + وكيل الذكاء الاصطناعي */}
          <div ref={calculatorRef} id="calculator" className="lg:col-span-7 scroll-mt-20">
            <div className="bg-white text-slate-900 p-4 sm:p-7 rounded-3xl shadow-2xl border border-slate-200">
              {step === 1 ? (
                <form onSubmit={calculateEstimate} className="space-y-4 sm:space-y-5">
                  <div className="border-b border-slate-100 pb-3.5">
                    <h2 className="text-lg sm:text-2xl font-black text-slate-900">
                      الحاسبة الهندسية الذكية لأسعار البصرة
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      اختر نوع الشغل ومنطقتك لتظهر لك المقايسة المفصّلة وتحليل الذكاء الاصطناعي فوراً:
                    </p>
                  </div>

                  {formError && (
                    <div className="bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm font-bold px-4 py-3 rounded-xl">
                      ⚠️ {formError}
                    </div>
                  )}

                  {/* 1. نوع الشغل */}
                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 mb-2">
                      1. نوع الشغل المطلوب
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {SERVICE_TYPES.map((svc) => (
                        <button
                          key={svc.id}
                          type="button"
                          onClick={() => handleSelectService(svc.id)}
                          className={`text-right p-3.5 rounded-2xl border-2 transition-all active:scale-[0.99] flex items-start gap-3 min-h-[64px] ${
                            serviceType === svc.id
                              ? 'border-emerald-600 bg-emerald-50'
                              : 'border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          <span className="text-2xl shrink-0">{svc.icon}</span>
                          <div>
                            <div className="font-extrabold text-sm text-slate-900">{svc.label}</div>
                            <div className="text-[11px] text-slate-500 leading-snug mt-0.5">
                              {svc.desc}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 2 & 3: المنطقة + القياس الحقيقي للخدمة */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                        2. المنطقة أو المجمع بالبصرة
                      </label>
                      <select
                        value={district}
                        onChange={(e) => setDistrict(e.target.value)}
                        className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-base outline-none focus:border-emerald-600"
                      >
                        {ALL_BASRA_AREAS.map((areaName) => (
                          <option key={areaName} value={areaName}>
                            {areaName}
                          </option>
                        ))}
                      </select>
                      <p className="text-[11px] text-emerald-700 font-bold mt-1">
                        📍 {getDistrictProfile(district).badge}
                      </p>
                    </div>

                    <div>
                      <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                        {qtyMeta.label}
                      </label>
                      {serviceType === 'solar' ? (
                        <select
                          value={quantity}
                          onChange={(e) => setQuantity(e.target.value)}
                          className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-base outline-none focus:border-emerald-600"
                        >
                          <option value="10">10 أمبير (إنارة + ثلاجة + سبلت إنفرتر واحد)</option>
                          <option value="15">15 أمبير (بيت متوسط + سبلتين إنفرتر)</option>
                          <option value="20">20 أمبير (بيت عائلي + 3 سبالت إنفرتر)</option>
                          <option value="30">30 أمبير (بيت كبير / طابقين كاملين)</option>
                        </select>
                      ) : (
                        <select required value={extraAnswer} onChange={(e) => setExtraAnswer(e.target.value)} className="w-full p-3.5 rounded-xl bg-white border-2 border-slate-200 focus:border-emerald-600 font-bold text-xs sm:text-sm text-slate-800 outline-none"><option value="" disabled>متى ناوي تباشر بالشغل؟ (اختر الموعد)</option><option value="جاهز للمباشرة خلال أيام (مستعجل \u{1F525})">\u{1F525} مستعجل - أباشر خلال أيام</option><option value="ناوي أباشر خلال أسبوعين إلى شهر \u{1F4C5}">\u{1F4C5} قريباً - خلال أسبوعين إلى شهر</option><option value="أستفسر عن التكلفة للمستقبل فقط \u{1F50D}">\u{1F50D} أستفسر عن التكلفة للمستقبل فقط</option></select>
                      </div>

                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] disabled:bg-slate-400 text-white font-extrabold text-sm sm:text-base py-4 rounded-xl shadow-lg transition min-h-[54px]"
                      >
                        {isSubmitting
                          ? 'جاري حفظ المقايسة...'
                          : 'احفظ المقايسة واطلب عروض الأسعار مجاناً الآن 👷‍♂️'}
                      </button>

                      <div className="relative flex items-center py-0.5">
                        <div className="flex-grow border-t border-slate-200" />
                        <span className="shrink mx-3 text-[11px] font-bold text-slate-400">أو مباشرة</span>
                        <div className="flex-grow border-t border-slate-200" />
                      </div>

                      <a
                        href={buildProjectCardWaUrl()}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          trackMetaEvent('Contact', {
                            source: 'hybrid_direct_wa_card',
                            service: serviceType,
                          })
                        }
                        className="block w-full text-center bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs sm:text-sm py-3.5 rounded-xl transition"
                      >
                        💬 افتح واتساب حسين مباشرةً مع بطاقة المقايسة الجاهزة
                      </a>

                      <p className="text-[11px] text-slate-500 text-center leading-relaxed">
                        🔒 رقمك محفوظ بسرية ولا يُنشر للعامة. الأرقام استرشادية وتُعتمد نهائياً بعد الكشف الميداني.
                      </p>
                    </form>
                  )}
                </div>
              ) : null}
            </div>
          </div>
        </div>

        {/* خدمة مكملة أسفل الحاسبة: الفحص الهندسي قبل الشراء والاستلام */}
        <div className="mt-10 sm:mt-14 bg-gradient-to-l from-slate-900 via-slate-900 to-emerald-950/80 border border-amber-400/35 rounded-3xl p-5 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xl">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-amber-400 text-slate-950 font-black text-[11px] px-2.5 py-1 rounded-full">
                📐 خدمة مستقلة — الفحص الهندسي قبل الشراء (Property Snagging)
              </span>
              <span className="text-emerald-300 text-xs font-extrabold">
                البصرة • بغداد • أربيل
              </span>
            </div>
            <h2 className="text-lg sm:text-2xl font-black text-white">
              قبل ما تشتري بيتاً أو تستلم شقة أو ترمّمها.. اكشف العيوب المخفية بالكاميرا الحرارية!
            </h2>
            <p className="text-slate-300 text-xs sm:text-sm max-w-3xl">
              نفحص التسريبات والرطوبة والعزل والكهرباء بأجهزة دقيقة ونعطيك تقريراً مصوراً يحمي أموالك قبل التوقيع أو بدء الترميم.
            </p>
          </div>
          <Link className="shrink-0 text-center bg-amber-400 hover:bg-amber-300 text-slate-950 font-black px-6 py-3.5 rounded-2xl text-sm shadow-lg transition" href="/services/snagging">
            احسب تكلفة الفحص الهندسي ←
          </Link>
        </div>

        {/* تنويه قانوني + رابط مهني منفصل ومنخفض البروز لبوابة الشركات (B2B) */}
        <div className="mt-8 border-t border-slate-800/80 pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-400">
          <p className="max-w-2xl leading-relaxed">
            تنويه مهني: المقايسة المعروضة استرشادية حسب متوسطات سوق البصرة وتخضع للكشف الميداني وجدول الكميات. دور «عقار مَخْرَج» هو تنظيم المقارنة والتحقق المبدئي، ويكون التعاقد والضمان التنفيذي مباشراً مع الجهة المنفذة ما لم يُطلب إشراف هندسي مستقل.
          </p>
          <Link className="shrink-0 text-slate-300 hover:text-emerald-400 font-bold underline underline-offset-4 transition" href="/b2b">
            هل تمثل شركة مقاولات أو مكتب هندسي؟ قدّم للاعتماد عبر بوابة الشركاء ←
          </Link>
        </div>
      </section>
    </main>
  );
}