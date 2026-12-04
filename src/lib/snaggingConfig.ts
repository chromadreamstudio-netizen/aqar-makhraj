export type SnaggingPropertyType = 'apartment' | 'house' | 'villa' | 'commercial';
export type SnaggingCity = 'البصرة' | 'بغداد' | 'أربيل' | 'محافظات أخرى';

export interface PropertyTypeOption {
  id: SnaggingPropertyType;
  label: string;
  subtitle: string;
  baseUsd: number;
  defaultArea: number;
}

export interface CityOption {
  id: SnaggingCity;
  label: string;
  multiplier: number;
  turnaround: string;
}

export const SNAGGING_PROPERTY_TYPES: PropertyTypeOption[] = [
  { id: 'apartment', label: 'شقة سكنية / مجمع', subtitle: 'استلام من مطور أو شراء مباشر', baseUsd: 120, defaultArea: 140 },
  { id: 'house', label: 'دار سكن / بيت', subtitle: 'فحص شامل للسطح والتأسيسات', baseUsd: 160, defaultArea: 200 },
  { id: 'villa', label: 'فيلا / بيت طابقين+', subtitle: 'فحص معماري وكهربائي متقدم', baseUsd: 240, defaultArea: 350 },
  { id: 'commercial', label: 'تجاري / بناية / مكتب', subtitle: 'أحمال كهربائية وعزل وإنشاءات', baseUsd: 300, defaultArea: 400 },
];

export const SNAGGING_CITIES: CityOption[] = [
  { id: 'البصرة', label: 'البصرة (المركز والأقضية)', multiplier: 1.0, turnaround: 'خلال 24 ساعة' },
  { id: 'بغداد', label: 'بغداد (الكرخ والرصافة)', multiplier: 1.15, turnaround: 'خلال 24–48 ساعة' },
  { id: 'أربيل', label: 'أربيل والمجمعات الحديثة', multiplier: 1.15, turnaround: 'خلال 24–48 ساعة' },
  { id: 'محافظات أخرى', label: 'باقي محافظات العراق', multiplier: 1.25, turnaround: 'خلال 48 ساعة' },
];

export const BUYER_SHIELD_ORIGINAL_ADDON_USD = 80;
export const BUYER_SHIELD_DISCOUNTED_ADDON_USD = 55;

export function calculateSnaggingPrice(params: {
  propertyType: SnaggingPropertyType;
  areaSqm: number;
  city: SnaggingCity;
  bundleBuyerShield: boolean;
}) {
  const prop =
    SNAGGING_PROPERTY_TYPES.find((p) => p.id === params.propertyType) ||
    SNAGGING_PROPERTY_TYPES[0];
  const city = SNAGGING_CITIES.find((c) => c.id === params.city) || SNAGGING_CITIES[0];

  const safeArea = Math.max(50, Math.min(2000, Number(params.areaSqm) || prop.defaultArea));
  const extraSteps = safeArea > 150 ? Math.ceil((safeArea - 150) / 100) : 0;
  const areaAddon = extraSteps * 35;

  const engineeringUsd = Math.round((prop.baseUsd + areaAddon) * city.multiplier);
  const shieldAddonUsd = params.bundleBuyerShield ? BUYER_SHIELD_DISCOUNTED_ADDON_USD : 0;
  const savingsUsd = params.bundleBuyerShield
    ? BUYER_SHIELD_ORIGINAL_ADDON_USD - BUYER_SHIELD_DISCOUNTED_ADDON_USD
    : 0;
  const totalUsd = engineeringUsd + shieldAddonUsd;

  return {
    engineeringUsd,
    shieldAddonUsd,
    savingsUsd,
    totalUsd,
    turnaround: city.turnaround,
  };
}

export const INSPECTION_DEVICES = [
  {
    icon: '🌡️',
    name: 'كاميرا التصوير الحراري (Thermal Imaging)',
    role: 'تكشف التسريبات المخفية خلف السيراميك وفراغات العزل الحراري في السطوح والجدران بدون تكسير.',
  },
  {
    icon: '💧',
    name: 'مقياس الرطوبة الرقمي العميق',
    role: 'يقيس نسبة الرطوبة المخفية داخل الجدران والسقوف قبل أن تظهر كبقع أملاح أو تقشّر أصباغ.',
  },
  {
    icon: '📐',
    name: 'ميزان الليزر 360° (Laser Level)',
    role: 'يفحص استقامة الجدران وميول أرضيات الحمامات والسطوح وزوايا الشبابيك بدقة ملليمترية.',
  },
  {
    icon: '⚡',
    name: 'فاحص الكهرباء والتأريض (Socket & Earth Tester)',
    role: 'يتأكد من سلامة التأريض الحقيقي، توزيع الأحمال للسبالت، وقواطع الحماية من التماس الكهربائي.',
  },
];

export const HIDDEN_DEFECTS = [
  {
    badge: 'الأكثر كلفة لاحقاً',
    icon: '💧',
    title: 'تسريبات التأسيسات الصحية والسباكة',
    desc: 'فحص ضغط الأنابيب المدفونة، تصريف المجاري، وميول أرضيات الحمامات والمطبخ قبل السكن.',
  },
  {
    badge: 'أساسي لصيف العراق 52°',
    icon: '☀️',
    title: 'ضعف العزل الحراري والسطوح (إيزوكام وشتايكر)',
    desc: 'رصد الجسور الحرارية وتسرب الحرارة من السقف والشبابيك لتجنب فواتير تبريد ومولدة مضاعفة.',
  },
  {
    badge: 'سلامة العائلة',
    icon: '⚡',
    title: 'عيوب الكهرباء والتأريض والأحمال',
    desc: 'كشف الأسلاك غير المطابقة، غياب التأريض، وضعف نقاط السبالت والسخانات في لوحة التوزيع.',
  },
  {
    badge: 'قوة تفاوضية فورية',
    icon: '🧱',
    title: 'عيوب الإنهاءات والتشطيبات والأبواب',
    desc: 'كشف تطبيل وتفريغ البورسلين، شقوق اللبخ، تسرب هواء شبابيك PVC، وإحكام الأبواب.',
  },
];

export interface SampleFinding {
  id: string;
  tabLabel: string;
  zone: string;
  deviceUsed: string;
  reading: string;
  severity: 'critical' | 'medium' | 'minor';
  severityLabel: string;
  issueTitle: string;
  technicalNote: string;
  actionRequired: string;
  estimatedRepairUsd: string;
}

export const SAMPLE_REPORT_FINDINGS: SampleFinding[] = [
  {
    id: 'thermal',
    tabLabel: '🌡️ تسريب وعزل حراري',
    zone: 'حمام الماستر + سقف الصالة',
    deviceUsed: 'كاميرا حرارية FLIR + مقياس رطوبة',
    reading: 'رطوبة 68% خلف السيراميك | فرق حراري +11.4°C بالسقف',
    severity: 'critical',
    severityLabel: 'حرج — يوقف الاستلام أو يخصم من السعر',
    issueTitle: 'تسريب مخفي في خط الماء الحار + ضعف عزل إيزوكام السطح',
    technicalNote:
      'تم رصد بقعة برودة ورطوبة عالية خلف جدار الخلاط لم تظهر بالعين المجردة بعد، مع فراغ واضح في العزل الحراري للسطح يرفع حرارة الصالة صيفاً.',
    actionRequired: 'إلزام المطور بفتح الوصلة وإعادة فحص الضغط وتصحيح طبقة العزل قبل التوقيع.',
    estimatedRepairUsd: '$1,450 – $2,200',
  },
  {
    id: 'electric',
    tabLabel: '⚡ كهرباء وتأريض',
    zone: 'لوحة التوزيع الرئيسية + نقاط السبالت',
    deviceUsed: 'فاحص التأريض والأحمال الرقمي',
    reading: 'التأريض مفقود في 4 مآخذ | قاطع السبلت 20A غير مطابق',
    severity: 'critical',
    severityLabel: 'حرج — خطر سلامة كهربائية',
    issueTitle: 'عدم ربط خط التأريض وضعف توزيع أحمال التبريد',
    technicalNote:
      'نقطتا السبلت في غرف النوم مربوطتان على قاطع واحد مع مآخذ المطبخ مما يسبب فصل الكهرباء وتلف الكمبريسر صيفاً.',
    actionRequired: 'فصل خطوط السبالت على قواطع مستقلة وربط التأريض الفعلي قبل الاستلام.',
    estimatedRepairUsd: '$450 – $850',
  },
  {
    id: 'plumbing',
    tabLabel: '🚰 سباكة وميول',
    zone: 'المطبخ + شرفة الاستقبال',
    deviceUsed: 'ميزان ليزر 360° + اختبار تصريف',
    reading: 'ميل عكسي 1.4 سم باتجاه باب الغرفة',
    severity: 'medium',
    severityLabel: 'متوسط — يُلزم البائع بالإصلاح',
    issueTitle: 'تجمّع مياه الغسيل بسبب ميل عكسي في أرضية الشرفة',
    technicalNote:
      'أظهر المسح بالليزر أن انحدار البلاط يتجه نحو العتبة الداخلية بدلاً من مصفاة التصريف، مما يسبب تسرب مياه الأمطار للداخل.',
    actionRequired: 'إعادة ضبط ميول البلاط وعزل العتبة بالسيليكون الهندسي.',
    estimatedRepairUsd: '$350 – $600',
  },
  {
    id: 'finishing',
    tabLabel: '🧱 إنهاءات وPVC',
    zone: 'الصالة الرئيسية + نوافذ الواجهة',
    deviceUsed: 'مطرقة فحص البلاط + فاحص إحكام النوافذ',
    reading: '14 بلاطة بورسلين مفرّغة + تسرب هواء وغبار بإطار PVC',
    severity: 'minor',
    severityLabel: 'ملاحظة إنهاءات — للتعديل قبل الدفع',
    issueTitle: 'تفريغ أسفل البورسلين وعدم إحكام ربل شبابيك PVC',
    technicalNote:
      'وجود فراغات هوائية تحت 14 قطعة بورسلين تعرضها للكسر السريع، مع فراغ 3 ملم في إغلاق نافذة الواجهة يسرّب الغبار وحرارة الصيف.',
    actionRequired: 'حقن أو استبدال القطع المفرّغة ومعايرة مفصلات وربل الـ PVC.',
    estimatedRepairUsd: '$500 – $900',
  },
];