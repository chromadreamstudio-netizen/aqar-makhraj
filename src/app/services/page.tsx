'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Navbar from '../../components/Navbar';
import { supabase } from '../../lib/supabase';
import {
  ADMIN_WHATSAPP,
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
  minIqd: number;
  maxIqd: number;
  materialsMinIqd: number;
  materialsMaxIqd: number;
  laborMinIqd: number;
  laborMaxIqd: number;
  contingencyMinIqd: number;
  contingencyMaxIqd: number;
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

const SERVICES_DISTRICT_GROUPS: { label: string; items: string[] }[] = [
  {
    label: '📍 شط العرب والتنومة',
    items: [
      'شط العرب - الأكوات الثالثة',
      'شط العرب - الأكوات الثانية',
      'شط العرب - الأكوات الأولى',
      'شط العرب - حي الموظفين',
      'شط العرب - الفيحاء',
      'شط العرب - باب الهوى',
      'شط العرب - الصالحية',
      'شط العرب - العجيراوية الشمالية',
      'شط العرب - مقاطعة الأساتذة',
      'شط العرب - حي النور',
      'شط العرب - الكرمة (كرمة علي)',
      'التنومة',
    ],
  },
  {
    label: '📍 مركز البصرة',
    items: [
      'الجزائر',
      'العشار',
      'الطويسة',
      'البراضعية',
      'الحكيمية',
      'دور الضباط',
      'بريهة',
      'الجمعيات',
      'الجبيلة',
      'الجنينة',
      'المشراق',
      'التحسينية',
      'العباسية',
      'مناوي لجم',
      'مناوي باشا',
      'الأندلس',
      'الجمهورية',
      'الأصمعي القديم',
      'الأصمعي الجديد',
      'حي الحسين',
      'الحيانية',
      'خمسة ميل',
      'الفنجانية (المعقل)',
      'المعقل',
      'الأبلّة',
      'النجيبية',
      'الأمن الداخلي',
      'حي المهندسين',
      'حي الخضراء',
      'حي الخليج',
      'حي القضاء',
      'حي الكفاءات',
      'حي الجامعة',
      'حي النرجس',
      'توزيع الصحة',
    ],
  },
  {
    label: '📍 القبلة وأبو الخصيب والزبير والمناطق الأخرى',
    items: [
      'القبلة - حي بغداد',
      'الطوبة والنخيلة',
      'القبلة',
      'أبو الخصيب - كوت الحجاج',
      'أبو الخصيب - حمدان',
      'أبو الخصيب - مهيجران',
      'أبو الخصيب - نهر خوز',
      'أبو الخصيب - الفيروزية',
      'أبو الخصيب - السيمر',
      'أبو الخصيب - جيكور',
      'أبو الخصيب',
      'الزبير - المربد القديم',
      'الزبير - المربد الجديد',
      'الزبير - الدريهمية',
      'الزبير - الشعيبة',
      'خور الزبير',
      'الزبير',
      'الهارثة',
      'القرنة',
      'الدير',
      'المدينة',
      'أم قصر',
      'سفوان',
      'الفاو',
    ],
  },
  {
    label: '🏗️ المجمعات السكنية بالبصرة',
    items: [
      'مجمع الأمل السكني',
      'مجمع النرجس السكني',
      'مجمع السندباد السكني',
      'مجمع الجوهرة السكني',
      'مجمع الرفاه السكني',
      'مجمع الفرح السكني',
      'مجمع شط العرب السكني',
      'مجمع ضفاف البصرة',
      'مجمع عين البصرة',
      'مجمع أفق البصرة',
      'مجمع الفردوس السكني',
      'مجمع بوابة البصرة',
      'مجمع النخيل السكني',
      'منطقة أخرى بالبصرة',
    ],
  },
];

const ALL_SERVICES_DISTRICTS = SERVICES_DISTRICT_GROUPS.flatMap((g) => g.items);

const DEFAULT_DISTRICT = 'شط العرب - الأكوات الثالثة';

function getDistrictProfile(districtName: string): DistrictProfile {
  const n = districtName || '';
  if (
    n.includes('مجمع') ||
    n.includes('عين البصرة') ||
    n.includes('الجزائر') ||
    n.includes('العشار') ||
    n.includes('البراضعية') ||
    n.includes('الطويسة') ||
    n.includes('الحكيمية') ||
    n.includes('دور الضباط') ||
    n.includes('بريهة') ||
    n.includes('الجمعيات') ||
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
    n.includes('الأكوات') ||
    n.includes('الموظفين') ||
    n.includes('العجيراوية') ||
    n.includes('أبو الخصيب') ||
    n.includes('أبي الخصيب') ||
    n.includes('كوت الحجاج') ||
    n.includes('حمدان') ||
    n.includes('مهيجران') ||
    n.includes('السيمر') ||
    n.includes('الفيروزية') ||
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
  if (
    n.includes('الزبير') ||
    n.includes('المربد') ||
    n.includes('الدريهمية') ||
    n.includes('الشعيبة') ||
    n.includes('سفوان') ||
    n.includes('القرنة')
  ) {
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

function roundIqd(amount: number): number {
  if (amount >= 10_000_000) return Math.round(amount / 250_000) * 250_000;
  if (amount >= 1_000_000) return Math.round(amount / 50_000) * 50_000;
  return Math.max(25_000, Math.round(amount / 25_000) * 25_000);
}

function formatIqdCompact(iqdAmount: number): string {
  const rounded = roundIqd(iqdAmount);
  if (rounded >= 1_000_000) {
    const millions = rounded / 1_000_000;
    const formatted = Number.isInteger(millions)
      ? millions.toFixed(0)
      : millions.toFixed(2).replace(/0$/, '').replace(/\.0$/, '');
    return `${formatted} مليون د.ع`;
  }
  return `${Math.round(rounded / 1000).toLocaleString('en-US')} ألف د.ع`;
}

function formatIqdRange(minIqd: number, maxIqd: number): string {
  return `من ${formatIqdCompact(minIqd)} إلى ${formatIqdCompact(maxIqd)}`;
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

async function copyToClipboardSafe(text: string): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below for iOS WebViews and restricted contexts
  }

  try {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.setAttribute('readonly', '');
    textArea.style.position = 'fixed';
    textArea.style.top = '0';
    textArea.style.left = '0';
    textArea.style.opacity = '0';
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    textArea.setSelectionRange(0, text.length);
    const copied = document.execCommand('copy');
    document.body.removeChild(textArea);
    return copied;
  } catch {
    return false;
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

  // ملاحظة العميل في الخطوة 1 ليحللها المستشار الهندسي الذكي
  const [projectDetails, setProjectDetails] = useState('');

  // نتائج الحاسبة بالدينار العراقي + وكيل الذكاء الاصطناعي
  const [breakdown, setBreakdown] = useState<EstimateBreakdown | null>(null);
  const [aiAdvice, setAiAdvice] = useState<AiAdvice | null>(null);
  const [aiSource, setAiSource] = useState<'gemini' | 'local_engine' | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  // بيانات التسليم لفريق البصرة + حالة النسخ الاحتياطي للآيفون
  const [phone, setPhone] = useState('');
  const [extraAnswer, setExtraAnswer] = useState('');
  const [websiteTrap, setWebsiteTrap] = useState('');
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [copiedTarget, setCopiedTarget] = useState<'none' | 'card' | 'phone'>('none');

  const normalizedAdmin = normalizeIraqiPhone(
    String(ADMIN_WHATSAPP || '9647726394755')
  );
  const cleanAdminWa =
    normalizedAdmin.length >= 10 ? normalizedAdmin : '9647726394755';
  const displayLocalWa = cleanAdminWa.startsWith('964')
    ? `0${cleanAdminWa.slice(3)}`
    : cleanAdminWa;
  const intlAdminWa = `+${cleanAdminWa}`;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const p = new URLSearchParams(window.location.search);
    const svc = p.get('service');
    const ok: ServiceId[] = [
      'finishing',
      'building',
      'solar',
      'ac',
      'kitchen',
      'waterproofing',
    ];
    if (svc && ok.includes(svc as ServiceId)) setServiceType(svc as ServiceId);
    const d = (p.get('district') || '').trim();
    if (d) {
      const m = ALL_SERVICES_DISTRICTS.find(
        (x) => x === d || x.includes(d) || d.includes(x)
      );
      if (m) setDistrict(m);
    }
    const a = Number(p.get('area') || 0);
    if (Number.isFinite(a) && a >= 20 && a <= 5000) {
      setQuantity(String(Math.round(a)));
    }
    const t = (p.get('title') || '').trim();
    if (t) setProjectDetails('بخصوص العقار على خريطة البصرة: ' + t);
  }, []);

  const handleSelectService = (id: ServiceId) => {
    setServiceType(id);
    setFormError('');
    const found = SERVICE_TYPES.find((s) => s.id === id);
    if (found) setQuantity(found.defaultQty);
  };

  const selectedServiceLabel =
    SERVICE_TYPES.find((s) => s.id === serviceType)?.label ||
    'ترميم وتأهيل بيت / شقة';

  const calculateEstimate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const qty = Number(quantity) || 0;
    const districtProfile = getDistrictProfile(district);

    if (
      serviceType === 'finishing' ||
      serviceType === 'building' ||
      serviceType === 'waterproofing'
    ) {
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

    let baseMinIqd = 0;
    let baseMaxIqd = 0;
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
      let rateIqd = 180_000;
      if (currentCondition === 'skeleton') {
        rateIqd =
          desiredFinish === 'commercial'
            ? 140_000
            : desiredFinish === 'deluxe'
            ? 230_000
            : 345_000;
        scopeLabel = `ترميم وتسليم مفتاح من الهيكل (${
          floorNum === 1 ? 'طابق واحد' : `${floorNum} طوابق`
        })`;
        durationDays = effectiveArea > 220 ? '45 - 75 يوم' : '30 - 50 يوم';
      } else if (currentCondition === 'old') {
        rateIqd =
          desiredFinish === 'commercial'
            ? 170_000
            : desiredFinish === 'deluxe'
            ? 260_000
            : 380_000;
        scopeLabel = `ترميم وتجديد شامل (${
          floorNum === 1 ? 'طابق واحد' : `${floorNum} طوابق`
        })`;
        durationDays = effectiveArea > 220 ? '40 - 65 يوم' : '25 - 45 يوم';
      } else {
        rateIqd =
          desiredFinish === 'commercial'
            ? 75_000
            : desiredFinish === 'deluxe'
            ? 125_000
            : 200_000;
        scopeLabel = `ترميم جزئي (${
          floorNum === 1 ? 'طابق واحد' : `${floorNum} طوابق`
        })`;
        durationDays = '10 - 20 يوم';
      }
      baseMinIqd = effectiveArea * rateIqd * 0.88;
      baseMaxIqd = effectiveArea * rateIqd * 1.12;
      if (includeSolar) {
        baseMinIqd += 4_800_000;
        baseMaxIqd += 6_600_000;
      }
      matShare = 0.58;
      laborShare = 0.32;
      unitLabel = floorNum > 1 ? `م² × ${floorNum} طوابق` : 'م²';
    } else if (serviceType === 'building') {
      const landFactor = landLevel === 'low' ? 1.12 : 1.0;
      if (buildScope === 'betlo') {
        baseMinIqd = qty * 85_000 * landFactor;
        baseMaxIqd = qty * 140_000 * landFactor;
        scopeLabel =
          landLevel === 'low'
            ? 'إعداد أرض منخفضة + دفن وحدل وبتلو يتحمل طابقين'
            : 'إعداد أرض ودفن وحدل وبتلو يتحمل طابقين';
        durationDays = '12 - 20 يوم';
        matShare = 0.65;
        laborShare = 0.25;
      } else if (buildScope === 'structure_1') {
        baseMinIqd = qty * 345_000 * landFactor;
        baseMaxIqd = qty * 465_000 * landFactor;
        scopeLabel = 'بناء هيكل أسود طابق واحد (كرستة وعمل)';
        durationDays = '45 - 65 يوم';
        matShare = 0.66;
        laborShare = 0.24;
      } else if (buildScope === 'structure_2') {
        baseMinIqd = qty * 395_000 * landFactor;
        baseMaxIqd = qty * 530_000 * landFactor;
        scopeLabel = 'بناء هيكل طابق واحد بأساس يتحمل طابقين';
        durationDays = '50 - 75 يوم';
        matShare = 0.66;
        laborShare = 0.24;
      } else {
        baseMinIqd = qty * 390_000 * landFactor;
        baseMaxIqd = qty * 575_000 * landFactor;
        scopeLabel = 'بناء محلات تجارية (هيكل وأساس)';
        durationDays = '40 - 65 يوم';
        matShare = 0.64;
        laborShare = 0.26;
      }
      unitLabel = 'م²';
    } else if (serviceType === 'solar') {
      const perAmpMinIqd = qty <= 10 ? 375_000 : qty <= 20 ? 335_000 : 305_000;
      const perAmpMaxIqd = qty <= 10 ? 495_000 : qty <= 20 ? 440_000 : 405_000;
      baseMinIqd = qty * perAmpMinIqd;
      baseMaxIqd = qty * perAmpMaxIqd;
      unitLabel = 'أمبير';
      scopeLabel = `منظومة طاقة شمسية ${qty} أمبير مع بطاريات ليثيوم`;
      durationDays = '2 - 4 أيام';
      matShare = 0.78;
      laborShare = 0.14;
    } else if (serviceType === 'ac') {
      const unitPricesIqd: Record<string, [number, number, string]> = {
        '1.5ton': [625_000, 870_000, 'سبالت 1.5 طن إنفرتر T3'],
        '2ton': [795_000, 1_100_000, 'سبالت 2 طن إنفرتر T3'],
        '3ton': [1_170_000, 1_620_000, 'سبالت 3 طن كنتوري/إنفرتر'],
        duct: [1_725_000, 2_475_000, 'تبريد مخفي / دكت مركزي'],
      };
      const [uMin, uMax, uLabel] = unitPricesIqd[acTonnage] || unitPricesIqd['2ton'];
      baseMinIqd = qty * uMin;
      baseMaxIqd = qty * uMax;
      unitLabel = 'جهاز';
      scopeLabel = `${qty} × ${uLabel} (تجهيز وتأسيس نحاس)`;
      durationDays = qty <= 4 ? '1 - 3 أيام' : '4 - 7 أيام';
      matShare = 0.76;
      laborShare = 0.16;
    } else if (serviceType === 'kitchen') {
      const perMeterIqd =
        desiredFinish === 'commercial'
          ? [270_000, 360_000]
          : desiredFinish === 'deluxe'
          ? [400_000, 540_000]
          : [600_000, 840_000];
      baseMinIqd = qty * perMeterIqd[0];
      baseMaxIqd = qty * perMeterIqd[1];
      unitLabel = 'متر طولي';
      scopeLabel = `تفصيل مطابخ حديثة / شبابيك PVC (${finishLabel})`;
      durationDays = '12 - 20 يوم';
      matShare = 0.65;
      laborShare = 0.25;
    } else {
      const ratesIqd: Record<string, [number, number, string]> = {
        isogam_single: [13_500, 21_000, 'إيزوكام طبقة واحدة مع برايمر'],
        isogam_double: [21_000, 31_500, 'إيزوكام طبقتين مضاعف ضد الرطوبة'],
        foam_shtayger: [28_500, 42_000, 'عزل حراري ومائي (فوم / شتايكر)'],
      };
      const [rMin, rMax, rLabel] = ratesIqd[waterproofType] || ratesIqd.isogam_double;
      baseMinIqd = qty * rMin;
      baseMaxIqd = qty * rMax;
      unitLabel = 'م² سطح';
      scopeLabel = rLabel;
      durationDays = '2 - 4 أيام';
      matShare = 0.64;
      laborShare = 0.26;
    }

    const finalMinIqd = roundIqd(baseMinIqd * districtProfile.factor);
    const finalMaxIqd = Math.max(
      finalMinIqd + 50_000,
      roundIqd(baseMaxIqd * districtProfile.factor)
    );
    const contShare = Math.max(0.08, 1 - matShare - laborShare);

    const nextBreakdown: EstimateBreakdown = {
      minIqd: finalMinIqd,
      maxIqd: finalMaxIqd,
      materialsMinIqd: roundIqd(finalMinIqd * matShare),
      materialsMaxIqd: roundIqd(finalMaxIqd * matShare),
      laborMinIqd: roundIqd(finalMinIqd * laborShare),
      laborMaxIqd: roundIqd(finalMaxIqd * laborShare),
      contingencyMinIqd: roundIqd(finalMinIqd * contShare),
      contingencyMaxIqd: roundIqd(finalMaxIqd * contShare),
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
    setCopiedTarget('none');
    setStep(2);

    trackMetaEvent('ViewContent', {
      content_name: `hybrid_calc_${serviceType}`,
      district,
      value: finalMinIqd,
      currency: 'IQD',
    });

    setTimeout(() => {
      calculatorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);

    try {
      const res = await fetch('/api/estimate-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serviceType,
          serviceLabel: selectedServiceLabel,
          district,
          zoneKey: districtProfile.zoneKey,
          districtNote: districtProfile.engineeringNote,
          quantity: qty,
          unitLabel,
          scopeLabel,
          finishLabel,
          includeSolar: serviceType === 'solar' ? true : includeSolar,
          estimatedMinIqd: finalMinIqd,
          estimatedMaxIqd: finalMaxIqd,
          estimatedRangeText: formatIqdRange(finalMinIqd, finalMaxIqd),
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
        if (data?.ok && data.advice) {
          setAiAdvice(data.advice);
          setAiSource(data.source || 'local_engine');
        }
      }
    } catch {
      // في حال انقطاع الشبكة المؤقت يعرض الملاحظة الهندسية الافتراضية بسلاسة
    } finally {
      setAiLoading(false);
    }
  };

  const cleanWaText = (t: string) =>
    t
      .replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]|[\u2600-\u27BF\uFE0F]/g, '')
      .replace(/[━═─—–]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

  const buildProjectCardWaText = (customerPhone?: string) => {
    if (!breakdown) return '';
    const lines = [
      'السلام عليكم فريق عقار مخرج بالبصرة',
      'اطلب عرض سعر رسمي وترتيب كشف ميداني لهذا المشروع:',
      `الخدمة: ${cleanWaText(selectedServiceLabel)}`,
      `الحي الصغير / المنطقة: ${cleanWaText(district)}`,
      `القياس: ${quantity} ${cleanWaText(breakdown.unitLabel)} - ${cleanWaText(breakdown.scopeLabel)}`,
      `التقدير التقريبي: ${cleanWaText(formatIqdRange(breakdown.minIqd, breakdown.maxIqd))}`,
      `المدة المتوقعة: ${cleanWaText(breakdown.durationDays)}`,
    ];
    if (projectDetails.trim()) {
      lines.push(`تفاصيل المكان: ${cleanWaText(projectDetails)}`);
    }
    if (extraAnswer.trim()) {
      lines.push(`موعد التنفيذ: ${cleanWaText(extraAnswer)}`);
    }
    if (customerPhone) {
      const normalized = normalizeIraqiPhone(customerPhone);
      lines.push(`رقمي: ${normalized || cleanWaText(customerPhone)}`);
    }
    lines.push('بانتظار تواصلكم لتثبيت السعر الرسمي.');
    return lines.join('\n');
  };

  const buildProjectCardWaUrl = (customerPhone?: string) => {
    const baseUrl = `https://api.whatsapp.com/send?phone=${cleanAdminWa}`;
    const text = buildProjectCardWaText(customerPhone);
    if (!text) return baseUrl;
    return `${baseUrl}&text=${encodeURIComponent(text)}`;
  };

  const handleCopyCard = async (customerPhone?: string) => {
    const text = buildProjectCardWaText(customerPhone);
    if (!text) return;
    const payload = `${text}\n\nرقم واتساب عقار مخرج (البصرة): ${intlAdminWa} (${displayLocalWa})`;
    const ok = await copyToClipboardSafe(payload);
    if (ok) {
      setCopiedTarget('card');
      trackMetaEvent('Contact', { source: 'services_copy_card', service: serviceType });
      setTimeout(() => setCopiedTarget('none'), 3500);
    }
  };

  const handleCopyPhone = async () => {
    const ok = await copyToClipboardSafe(intlAdminWa);
    if (ok) {
      setCopiedTarget('phone');
      trackMetaEvent('Contact', { source: 'services_copy_phone', service: serviceType });
      setTimeout(() => setCopiedTarget('none'), 3500);
    }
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

    const iqdRangeSummary = formatIqdRange(breakdown.minIqd, breakdown.maxIqd);
    const combinedNotes = [
      `التقدير التقريبي: ${iqdRangeSummary}`,
      `القياس: ${quantity} ${breakdown.unitLabel}`,
      `التفصيل: ${breakdown.scopeLabel}`,
      `المدة: ${breakdown.durationDays}`,
      projectDetails.trim() ? `وصف العميل: ${projectDetails.trim()}` : '',
      extraAnswer.trim() ? `موعد التنفيذ: ${extraAnswer.trim()}` : '',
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

    const marketRate = USD_TO_IQD_MARKET || 1500;
    const { error } = await supabase.from('service_requests').insert([
      {
        service_type: serviceType,
        district,
        area_sqm: Number(quantity) || 0,
        current_condition: effectiveCondition,
        finish_level: desiredFinish,
        include_solar: serviceType === 'solar' ? true : includeSolar,
        estimated_min_usd: Math.round(breakdown.minIqd / marketRate),
        estimated_max_usd: Math.round(breakdown.maxIqd / marketRate),
        notes: combinedNotes.slice(0, 600),
        phone_number: normalizedPhone,
        status: 'new',
      },
    ]);

    if (!error) {
      trackMetaEvent('Lead', {
        content_name: selectedServiceLabel,
        district,
        value: breakdown.minIqd,
        currency: 'IQD',
      });

      await notifyLead({
        category: extraAnswer.includes('للمستقبل فقط')
          ? `🔍 [استفسار مستقبلي] حاسبة - ${selectedServiceLabel}`
          : `🔥 [زبون جاد - مقاولات] حاسبة - ${selectedServiceLabel}`,
        summary: `الحي الصغير: ${district} | القياس: ${quantity} ${breakdown.unitLabel} | التقدير التقريبي: ${iqdRangeSummary}`,
        extra: combinedNotes.slice(0, 350),
        phone: normalizedPhone,
      });
    }

    setIsSubmitting(false);
    if (error) {
      setFormError(
        'حدث خطأ مؤقت أثناء الحفظ، يمكنك مراسلتنا بالبطاقة الجاهزة مباشرة عبر زر الواتساب أو نسخها أدناه.'
      );
    } else {
      setIsSuccess(true);
    }
  };

  const waQuickVoiceUrl = `https://api.whatsapp.com/send?phone=${cleanAdminWa}&text=${encodeURIComponent(
    `السلام عليكم فريق عقار مخرج، اريد عرض سعر رسمي وترتيب كشف ميداني لمشروع ${cleanWaText(selectedServiceLabel)} في البصرة - ${cleanWaText(district)}، سارسل التفاصيل ببصمة صوتية.`
  )}`;

  const qtyMeta = (() => {
    switch (serviceType) {
      case 'solar':
        return { label: '3. القدرة المطلوبة (أمبير)', placeholder: '15', min: 5, max: 60 };
      case 'ac':
        return { label: '3. عدد أجهزة السبلت', placeholder: '4', min: 1, max: 30 };
      case 'kitchen':
        return {
          label: '3. طول المطبخ / الشبابيك (متر طولي)',
          placeholder: '8',
          min: 2,
          max: 60,
        };
      case 'waterproofing':
        return { label: '3. مساحة السطح (م²)', placeholder: '150', min: 20, max: 5000 };
      default:
        return {
          label: '3. مساحة الأرض أو الطابق (م²)',
          placeholder: '150',
          min: 20,
          max: 5000,
        };
    }
  })();

  return (
    <main className="min-h-screen bg-slate-950 text-white font-sans overflow-x-hidden" dir="rtl">
      <Navbar />

      <section className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-6 sm:py-10 lg:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
          {/* العمود الأيمن: الوعد والقيمة الحقيقية للعميل */}
          <div className="lg:col-span-5 space-y-4 sm:space-y-5">
            <span className="inline-block bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 font-extrabold px-3.5 py-1.5 rounded-full text-xs">
              🧮 حاسبة تكلفة البناء والترميم بالبصرة — مجاناً 100% (بالدينار العراقي)
            </span>
            <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black leading-tight">
              اعرف التكلفة التقريبية لحيّك بالبصرة مجاناً..{' '}
              <span className="text-emerald-400">قبل ما تحچي ويه أي مقاول!</span>
            </h1>
            <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
              أدخل تفاصيل مشروعك واحصل <strong className="text-white">مجاناً خلال 10 ثوانٍ</strong> على{' '}
              <strong className="text-emerald-300">نطاق تكلفة تقريبي بالدينار العراقي فقط</strong>{' '}
              مقسّم (المواد + العمل + المدة) حسب حيّك الصغير بالبصرة، مع{' '}
              <strong className="text-white">تشخيص هندسي ذكي</strong> يكشف لك فخاخ التنفيذ — وبعدها إذا رغبت، نرتّب لك كشفاً ميدانياً وعرض سعر رسمياً ومكتوباً بإشراف المنصة وبـ 0% عمولة عليك.
            </p>

            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-2.5">
              <div className="text-xs font-black text-amber-400">ماذا تحصل عليه مجاناً خلال 10 ثوانٍ؟</div>
              <div className="space-y-2 text-xs sm:text-sm text-slate-300">
                <div className="flex items-start gap-2.5">
                  <span className="bg-emerald-500/20 text-emerald-300 font-black px-2 py-0.5 rounded-md text-xs">1</span>
                  <span>نطاق تكلفة تقريبي بالدينار العراقي فقط (الكرستة، أجور العمل، النقل والهدر، وعدد الأيام).</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <span className="bg-emerald-500/20 text-emerald-300 font-black px-2 py-0.5 rounded-md text-xs">2</span>
                  <span>تحليل مجاني من المستشار الهندسي الذكي ينبّهك لطبيعة تربة/رطوبة حيّك وأفخاخ المقاولين.</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <span className="bg-emerald-500/20 text-emerald-300 font-black px-2 py-0.5 rounded-md text-xs">3</span>
                  <span>بطاقة مشروع جاهزة للتحويل إلى واتساب فريق البصرة لترتيب الكشف الميداني وتثبيت السعر الرسمي.</span>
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

          {/* العمود الأيسر: الحاسبة بالدينار العراقي + المستشار الذكي */}
          <div ref={calculatorRef} id="calculator" className="lg:col-span-7 scroll-mt-20">
            <div className="bg-white text-slate-900 p-4 sm:p-7 rounded-3xl shadow-2xl border border-slate-200">
              {step === 1 ? (
                <form onSubmit={calculateEstimate} className="space-y-4 sm:space-y-5">
                  <div className="border-b border-slate-100 pb-3.5">
                    <h2 className="text-lg sm:text-2xl font-black text-slate-900">
                      حاسبة تكلفة البناء والترميم بالبصرة (مجاناً)
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      اختر نوع الشغل وحيّك الصغير ليظهر لك النطاق التقريبي بالدينار العراقي وتحليل الذكاء الاصطناعي فوراً:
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

                  {/* 2 & 3: الحي الصغير + القياس الحقيقي للخدمة */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                        2. الحي الصغير أو المجمع بالبصرة
                      </label>
                      <select
                        value={district}
                        onChange={(e) => setDistrict(e.target.value)}
                        className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-base outline-none focus:border-emerald-600"
                      >
                        {SERVICES_DISTRICT_GROUPS.map((grp) => (
                          <optgroup key={grp.label} label={grp.label}>
                            {grp.items.map((areaName) => (
                              <option key={areaName} value={areaName}>
                                {areaName}
                              </option>
                            ))}
                          </optgroup>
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
                        <input
                          type="number"
                          inputMode="numeric"
                          required
                          min={qtyMeta.min}
                          max={qtyMeta.max}
                          value={quantity}
                          onChange={(e) => setQuantity(e.target.value)}
                          className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-base outline-none focus:border-emerald-600"
                          placeholder={qtyMeta.placeholder}
                        />
                      )}
                    </div>
                  </div>

                  {/* خيارات مخصصة لكل خدمة */}
                  {serviceType === 'building' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                          4. نوع البناء المطلوب
                        </label>
                        <select
                          value={buildScope}
                          onChange={(e) => setBuildScope(e.target.value)}
                          className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-sm sm:text-base outline-none focus:border-emerald-600"
                        >
                          <option value="structure_2">هيكل طابق واحد (أساس يتحمل طابقين)</option>
                          <option value="structure_1">هيكل طابق واحد فقط (كرستة وعمل)</option>
                          <option value="betlo">إعداد أرض ودفن وحدل وبتلو فقط</option>
                          <option value="shops">بناء محلات تجارية</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                          5. مستوى الأرض مقارنة بالشارع
                        </label>
                        <select
                          value={landLevel}
                          onChange={(e) => setLandLevel(e.target.value)}
                          className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-sm sm:text-base outline-none focus:border-emerald-600"
                        >
                          <option value="normal">مساوية للشارع (دفن عادي)</option>
                          <option value="low">منخفضة (تحتاج دفن سبيس وحدل إضافي)</option>
                        </select>
                      </div>
                    </div>
                  )}

                  {serviceType === 'ac' && (
                    <div>
                      <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                        4. نوع وطنية التبريد المطلوبة
                      </label>
                      <select
                        value={acTonnage}
                        onChange={(e) => setAcTonnage(e.target.value)}
                        className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-base outline-none focus:border-emerald-600"
                      >
                        <option value="1.5ton">سبلت 1.5 طن إنفرتر T3 (غرف نوم)</option>
                        <option value="2ton">سبلت 2 طن إنفرتر T3 (صالة وغرف كبيرة)</option>
                        <option value="3ton">سبلت 3 طن كنتوري / إنفرتر (استقبال)</option>
                        <option value="duct">تبريد مركزي / دكت مخفي</option>
                      </select>
                    </div>
                  )}

                  {serviceType === 'waterproofing' && (
                    <div>
                      <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                        4. نوع العزل المطلوب
                      </label>
                      <select
                        value={waterproofType}
                        onChange={(e) => setWaterproofType(e.target.value)}
                        className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-base outline-none focus:border-emerald-600"
                      >
                        <option value="isogam_double">إيزوكام طبقتين مضاعف (الأنسب للبصرة)</option>
                        <option value="isogam_single">إيزوكام طبقة واحدة مع دهان أساس</option>
                        <option value="foam_shtayger">عزل حراري ومائي (فوم / شتايكر)</option>
                      </select>
                    </div>
                  )}

                  {(serviceType === 'finishing' || serviceType === 'kitchen') && (
                    <>
                      {serviceType === 'finishing' && (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div className="sm:col-span-2">
                            <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                              4. الحالة الحالية للبيت أو الشقة
                            </label>
                            <select
                              value={currentCondition}
                              onChange={(e) => setCurrentCondition(e.target.value)}
                              className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-sm sm:text-base outline-none focus:border-emerald-600"
                            >
                              <option value="skeleton">على الهيكل (بناء جديد يحتاج ترميم وتسليم مفتاح)</option>
                              <option value="old">بيت / شقة قديمة (ترميم شامل ومعالجة رطوبة)</option>
                              <option value="partial">ترميم جزئي (صبغ، سيراميك، صحيات، سقوف)</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                              عدد الطوابق
                            </label>
                            <select
                              value={floors}
                              onChange={(e) => setFloors(e.target.value)}
                              className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-base outline-none focus:border-emerald-600"
                            >
                              <option value="1">طابق واحد</option>
                              <option value="2">طابقان</option>
                              <option value="3">3 طوابق</option>
                            </select>
                          </div>
                        </div>
                      )}

                      <div>
                        <label className="block text-xs font-extrabold text-slate-700 mb-2">
                          مستوى الكرستة والشغل
                        </label>
                        <div className="grid grid-cols-3 gap-2">
                          {[
                            { id: 'commercial', icon: '🥉', title: 'اقتصادي' },
                            { id: 'deluxe', icon: '🥈', title: 'درجة أولى' },
                            { id: 'super_deluxe', icon: '🥇', title: 'VIP فاخر' },
                          ].map((lvl) => (
                            <button
                              key={lvl.id}
                              type="button"
                              onClick={() => setDesiredFinish(lvl.id)}
                              className={`p-3 rounded-xl border-2 text-center transition-all active:scale-[0.98] ${
                                desiredFinish === lvl.id
                                  ? 'border-emerald-600 bg-emerald-50'
                                  : 'border-slate-200 hover:bg-slate-50'
                              }`}
                            >
                              <div className="text-xl mb-1">{lvl.icon}</div>
                              <div className="text-xs font-extrabold text-slate-800">{lvl.title}</div>
                            </button>
                          ))}
                        </div>
                      </div>
                    </>
                  )}

                  {serviceType === 'finishing' && (
                    <label className="flex items-center gap-3 bg-amber-50 p-3.5 rounded-xl border border-amber-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={includeSolar}
                        onChange={(e) => setIncludeSolar(e.target.checked)}
                        className="w-5 h-5 accent-emerald-600 shrink-0"
                      />
                      <span className="text-xs sm:text-sm font-bold text-slate-800">
                        أضف تسعيرة منظومة طاقة شمسية 15 أمبير ويا الشغل ☀️
                      </span>
                    </label>
                  )}

                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                      ملاحظة أو مشكلة معينة يحللها لك المستشار الذكي مجاناً (اختياري)
                    </label>
                    <input
                      type="text"
                      value={projectDetails}
                      onChange={(e) => setProjectDetails(e.target.value)}
                      placeholder="مثال: عندي رطوبة بالطابق الأرضي / أريد تأسيس أساس يتحمل طابقين..."
                      className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-medium text-sm sm:text-base outline-none focus:border-emerald-600"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-slate-900 hover:bg-emerald-600 active:scale-[0.99] text-white font-extrabold text-base py-4 rounded-xl transition-all shadow-lg min-h-[54px]"
                  >
                    احسب التكلفة التقريبية مجاناً الآن (بالدينار العراقي) 🧮
                  </button>

                  <a
                    href={waQuickVoiceUrl}
                    onClick={() => trackMetaEvent('Contact', { source: 'services_voice_wa' })}
                    className="block w-full text-center bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-extrabold text-xs sm:text-sm py-3.5 rounded-xl transition-all"
                  >
                    🎙️ مستعجل؟ دزّ بصمة صوتية مباشرة بالواتساب لترتيب الكشف وعرض السعر
                  </a>
                </form>
              ) : breakdown ? (
                <div className="space-y-5">
                  <div className="flex flex-wrap justify-between items-center gap-2 border-b border-slate-100 pb-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-extrabold text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
                        {selectedServiceLabel} • {district}
                      </span>
                      <span className="text-[11px] font-bold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-full">
                        {quantity} {breakdown.unitLabel}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setFormError('');
                        setStep(1);
                      }}
                      className="text-xs font-extrabold text-slate-500 hover:text-slate-900 py-1 px-2"
                    >
                      تعديل الحساب ←
                    </button>
                  </div>

                  <div className="bg-slate-900 text-white p-5 sm:p-6 rounded-2xl border-b-4 border-emerald-500 shadow-lg text-center space-y-2.5">
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <span className="inline-block text-[11px] font-bold bg-emerald-500/20 text-emerald-300 px-3 py-0.5 rounded-full">
                        {breakdown.districtProfile.badge}
                      </span>
                      <span className="inline-block text-[11px] font-bold bg-amber-400/20 text-amber-300 px-3 py-0.5 rounded-full">
                        تقدير مجاني بالدينار العراقي فقط
                      </span>
                    </div>
                    <div className="text-xs text-slate-300 font-bold">
                      النطاق التقديري التقريبي للتنفيذ ({breakdown.scopeLabel}):
                    </div>
                    <div className="text-2xl sm:text-3xl font-black text-emerald-400 tracking-tight">
                      {formatIqdRange(breakdown.minIqd, breakdown.maxIqd)}
                    </div>
                    <div className="text-xs text-slate-300 font-semibold" dir="ltr">
                      {breakdown.minIqd.toLocaleString('en-US')} – {breakdown.maxIqd.toLocaleString('en-US')} IQD
                    </div>
                    <p className="text-[11px] sm:text-xs text-slate-400 pt-1 leading-relaxed">
                      * نطاق تقريبي استرشادي حسب متوسط أسعار سوق البصرة اليوم — ويُثبّت السعر الرسمي النهائي كتابياً بعد الكشف الميداني وجدول الكميات.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
                    <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3">
                      <div className="text-[11px] font-bold text-slate-500">الكرستة والمواد</div>
                      <div className="text-xs font-black text-slate-900 mt-1">
                        {formatIqdCompact(breakdown.materialsMinIqd)} – {formatIqdCompact(breakdown.materialsMaxIqd)}
                      </div>
                    </div>
                    <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3">
                      <div className="text-[11px] font-bold text-slate-500">أجور العمل</div>
                      <div className="text-xs font-black text-slate-900 mt-1">
                        {formatIqdCompact(breakdown.laborMinIqd)} – {formatIqdCompact(breakdown.laborMaxIqd)}
                      </div>
                    </div>
                    <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3">
                      <div className="text-[11px] font-bold text-slate-500">النقل والهدر</div>
                      <div className="text-xs font-black text-slate-900 mt-1">
                        {formatIqdCompact(breakdown.contingencyMinIqd)} – {formatIqdCompact(breakdown.contingencyMaxIqd)}
                      </div>
                    </div>
                    <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3">
                      <div className="text-[11px] font-bold text-emerald-700">المدة المتوقعة</div>
                      <div className="text-xs font-black text-emerald-950 mt-1">
                        {breakdown.durationDays}
                      </div>
                    </div>
                  </div>

                  <div className="bg-slate-900 text-white rounded-2xl p-4 sm:p-5 border border-emerald-500/30 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-lg">🤖</span>
                        <h4 className="font-black text-xs sm:text-sm text-emerald-400">
                          تشخيص المستشار الهندسي الذكي لمنطقة {district} (مجاناً)
                        </h4>
                      </div>
                      {aiSource && !aiLoading && (
                        <span className="text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                          {aiSource === 'gemini' ? 'تحليل ذكي مباشر' : 'محرك البصرة الهندسي'}
                        </span>
                      )}
                    </div>

                    {aiLoading ? (
                      <div className="space-y-2 animate-pulse">
                        <div className="h-3.5 bg-slate-800 rounded w-5/6" />
                        <div className="h-3.5 bg-slate-800 rounded w-full" />
                        <div className="h-3.5 bg-slate-800 rounded w-4/6" />
                      </div>
                    ) : aiAdvice ? (
                      <div className="space-y-2.5 text-xs sm:text-sm leading-relaxed">
                        <div className="bg-slate-800/80 rounded-xl p-3 border border-slate-700/70">
                          <span className="font-black text-emerald-300">📍 طبيعة منطقتك: </span>
                          <span className="text-slate-200">{aiAdvice.areaInsight}</span>
                        </div>
                        <div className="bg-amber-500/10 rounded-xl p-3 border border-amber-400/25">
                          <span className="font-black text-amber-300">⚠️ فخ شائع احذر منه: </span>
                          <span className="text-slate-200">{aiAdvice.contractorTrap}</span>
                        </div>
                        <div className="bg-emerald-500/10 rounded-xl p-3 border border-emerald-400/25">
                          <span className="font-black text-emerald-300">💡 نصيحة للتوفير: </span>
                          <span className="text-slate-200">{aiAdvice.smartTip}</span>
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                        <span className="font-black text-emerald-400">ملاحظة هندسية لمنطقة {district}: </span>
                        {breakdown.districtProfile.engineeringNote}. يُثبّت السعر والمواصفات وجدول الكميات كتابياً قبل دفع أي مبلغ.
                      </p>
                    )}
                  </div>

                  {isSuccess ? (
                    <div className="bg-emerald-50 border-2 border-emerald-300 rounded-2xl p-5 text-center space-y-3.5">
                      <div className="text-4xl">✅</div>
                      <h4 className="font-black text-lg text-emerald-950">
                        تم حفظ مقايستك وإبلاغ فريقنا بالبصرة!
                      </h4>
                      <p className="text-xs sm:text-sm text-emerald-900 leading-relaxed">
                        سيتواصل معك فريقنا قريباً — وإذا كنت مستعجلاً وتريد إرسال{' '}
                        <strong className="text-emerald-950">بطاقة مشروعك الجاهزة</strong> الآن مباشرة بالواتساب اضغط الزر أدناه:
                      </p>
                      <a
                        href={buildProjectCardWaUrl(phone)}
                        onClick={() => trackMetaEvent('Contact', { source: 'hybrid_success_wa' })}
                        className="block w-full bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold py-4 rounded-xl shadow-lg transition text-sm sm:text-base"
                      >
                        💬 إرسال بطاقة المقايسة الجاهزة عبر واتساب الآن
                      </a>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handleCopyCard(phone)}
                          className="w-full bg-white hover:bg-emerald-100 text-emerald-900 border border-emerald-300 font-extrabold text-xs py-3 rounded-xl transition"
                        >
                          {copiedTarget === 'card'
                            ? '✅ تم نسخ رسالة المقايسة والرقم'
                            : '📋 نسخ رسالة المقايسة والرقم'}
                        </button>
                        <button
                          type="button"
                          onClick={handleCopyPhone}
                          className="w-full bg-white hover:bg-emerald-100 text-emerald-900 border border-emerald-300 font-extrabold text-xs py-3 rounded-xl transition"
                          dir="ltr"
                        >
                          {copiedTarget === 'phone'
                            ? '✅ تم نسخ الرقم'
                            : `📞 نسخ رقم الواتساب: ${displayLocalWa}`}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <form
                      onSubmit={handleSubmitLead}
                      className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3.5"
                    >
                      <input
                        type="text"
                        tabIndex={-1}
                        autoComplete="off"
                        value={websiteTrap}
                        onChange={(e) => setWebsiteTrap(e.target.value)}
                        className="hidden"
                        aria-hidden="true"
                      />

                      <div className="space-y-1">
                        <h4 className="font-black text-sm sm:text-base text-slate-900">
                          الخطوة الأخيرة: ثبّت عرض سعر رسمي ومكتوب لهذه المقايسة (0% عمولة عليك)
                        </h4>
                        <p className="text-xs text-emerald-800 font-bold">
                          💬{' '}
                          {aiAdvice?.qualifyingQuestion ||
                            'متى ناوي تباشر بالشغل، وهل لديك صور أو تفاصيل إضافية؟'}
                        </p>
                      </div>

                      {formError && (
                        <div className="bg-red-50 border border-red-200 text-red-700 text-xs font-bold px-3.5 py-2.5 rounded-xl">
                          ⚠️ {formError}
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <input
                          type="tel"
                          inputMode="tel"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="رقم الواتساب (077xxxxxxxx)"
                          className="w-full p-3.5 rounded-xl bg-white border-2 border-slate-200 focus:border-emerald-600 font-bold text-center text-base outline-none"
                          dir="ltr"
                        />
                        <select
                          required
                          value={extraAnswer}
                          onChange={(e) => setExtraAnswer(e.target.value)}
                          className="w-full p-3.5 rounded-xl bg-white border-2 border-slate-200 focus:border-emerald-600 font-bold text-xs sm:text-sm text-slate-800 outline-none"
                        >
                          <option value="" disabled>
                            متى ناوي تباشر بالشغل؟ (اختر الموعد)
                          </option>
                          <option value="جاهز للمباشرة خلال أيام (مستعجل 🔥)">
                            🔥 مستعجل - أباشر خلال أيام
                          </option>
                          <option value="ناوي أباشر خلال أسبوعين إلى شهر 📅">
                            📅 قريباً - خلال أسبوعين إلى شهر
                          </option>
                          <option value="أستفسر عن التكلفة للمستقبل فقط 🔍">
                            🔍 أستفسر عن التكلفة للمستقبل فقط
                          </option>
                        </select>
                      </div>

                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] disabled:bg-slate-400 text-white font-extrabold text-sm sm:text-base py-4 rounded-xl shadow-lg transition min-h-[54px]"
                      >
                        {isSubmitting
                          ? 'جاري حفظ المقايسة...'
                          : 'احفظ المقايسة واطلب عرض السعر الرسمي مجاناً 👷‍♂️'}
                      </button>

                      <div className="relative flex items-center py-0.5">
                        <div className="flex-grow border-t border-slate-200" />
                        <span className="shrink mx-3 text-[11px] font-bold text-slate-400">
                          أو مباشرة
                        </span>
                        <div className="flex-grow border-t border-slate-200" />
                      </div>

                      <a
                        href={buildProjectCardWaUrl()}
                        onClick={() =>
                          trackMetaEvent('Contact', {
                            source: 'hybrid_direct_wa_card',
                            service: serviceType,
                          })
                        }
                        className="block w-full text-center bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs sm:text-sm py-3.5 rounded-xl transition"
                      >
                        💬 افتح واتساب المنصة مباشرةً مع بطاقة المقايسة الجاهزة
                      </a>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => handleCopyCard()}
                          className="w-full bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 font-extrabold text-xs py-3 rounded-xl transition"
                        >
                          {copiedTarget === 'card'
                            ? '✅ تم نسخ رسالة المقايسة والرقم'
                            : '📋 نسخ رسالة المقايسة والرقم'}
                        </button>
                        <button
                          type="button"
                          onClick={handleCopyPhone}
                          className="w-full bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 font-extrabold text-xs py-3 rounded-xl transition"
                          dir="ltr"
                        >
                          {copiedTarget === 'phone'
                            ? '✅ تم نسخ الرقم'
                            : `📞 نسخ الرقم: ${displayLocalWa}`}
                        </button>
                      </div>

                      <p className="text-[11px] text-slate-500 text-center leading-relaxed">
                        🔒 رقمك محفوظ بسرية ولا يُنشر للعامة. الأرقام التقريبية بالدينار العراقي استرشادية وتُعتمد نهائياً بعد الكشف الميداني.
                      </p>
                    </form>
                  )}
                </div>
              ) : null}
            </div>
          </div>
        </div>

        {/* ربط دائري مع خريطة أحياء البصرة */}
        <div className="mt-10 sm:mt-14 bg-gradient-to-l from-slate-900 via-slate-900 to-emerald-950/80 border border-emerald-400/35 rounded-3xl p-5 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xl">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-emerald-400 text-slate-950 font-black text-[11px] px-2.5 py-1 rounded-full">
                🗺️ خريطة أحياء ومجمعات البصرة — لا للسعر عالخاص
              </span>
              <span className="text-emerald-300 text-xs font-extrabold">
                73+ حياً صغيراً ومجمعاً سكنياً
              </span>
            </div>
            <h2 className="text-lg sm:text-2xl font-black text-white">
              تبحث عن قطعة أرض للبناء أو بيت جاهز في ({district})؟
            </h2>
            <p className="text-slate-300 text-xs sm:text-sm max-w-3xl">
              تصفح أحدث عروض البيع والأراضي والمجمعات السكنية بأسعارها المعلنة مباشرة على الخريطة، أو أرسل طلبك لفريقنا الميداني ليجيبلك أنسب العروض من مكاتب الحي.
            </p>
          </div>
          <Link
            className="shrink-0 text-center bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black px-6 py-3.5 rounded-2xl text-sm shadow-lg transition"
            href={`/explore?type=sale&district=${encodeURIComponent(district)}`}
          >
            افتح خريطة ({district}) الآن ←
          </Link>
        </div>

        {/* تنويه قانوني + رابط بوابة الشركاء (B2B) */}
        <div className="mt-8 border-t border-slate-800/80 pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-400">
          <p className="max-w-2xl leading-relaxed">
            تنويه مهني: المقايسة المعروضة بالدينار العراقي استرشادية وتقريبية حسب متوسطات سوق البصرة وتخضع للكشف الميداني وجدول الكميات. دور «عقار مَخْرَج» هو تنظيم التسعير وربط العميل بمقاولين معتمدين، ويكون التعاقد والضمان التنفيذي مباشراً مع الجهة المنفذة.
          </p>
          <Link className="shrink-0 text-slate-300 hover:text-emerald-400 font-bold underline underline-offset-4 transition" href="/b2b">
            هل تمثل مكتب عقار أو شركة مقاولات؟ انضم مجاناً عبر بوابة الشركاء ←
          </Link>
        </div>
      </section>
    </main>
  );
}