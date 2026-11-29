export interface BasraDistrict {
  name: string;
  lat: number;
  lng: number;
  baseSqmUsd: number; // متوسط سعر المتر الجاهز بالدولار وفق السوق البصري
  avgRentUsd: number; // متوسط الإيجار الشهري لشقة مجددة بالدولار
  category: 'compound' | 'neighborhood';
}

export type DeedType = 'tapu_sirf' | 'investment_contract' | 'agricultural';

export const DEED_OPTIONS: { id: DeedType; label: string; note: string }[] = [
  { id: 'tapu_sirf', label: 'طابو صرف (ملك صرف)', note: 'أعلى قيمة سوقية وسيولة في البيع' },
  { id: 'investment_contract', label: 'عقد استثماري / مجمع سكني', note: 'مجمعات البصرة الحديثة بالتقسيط أو الكاش' },
  { id: 'agricultural', label: 'طابو زراعي (سند 25)', note: 'سعر أقل بـ 40% إلى 50% عن الطابو الصرف' },
];

export const ADMIN_WHATSAPP = '9647726394755';
export const USD_TO_IQD_MARKET = 1500;

export const BASRA_DISTRICTS: BasraDistrict[] = [
  { name: 'الجزائر', lat: 30.5092, lng: 47.8265, baseSqmUsd: 1350, avgRentUsd: 800, category: 'neighborhood' },
  { name: 'العشار', lat: 30.5174, lng: 47.8358, baseSqmUsd: 1250, avgRentUsd: 650, category: 'neighborhood' },
  { name: 'البراضعية', lat: 30.4935, lng: 47.8482, baseSqmUsd: 1200, avgRentUsd: 700, category: 'neighborhood' },
  { name: 'مجمع الفرح السكني', lat: 30.5415, lng: 47.7890, baseSqmUsd: 1200, avgRentUsd: 650, category: 'compound' },
  { name: 'مجمع الرفاه السكني', lat: 30.5480, lng: 47.7820, baseSqmUsd: 1180, avgRentUsd: 620, category: 'compound' },
  { name: 'الحكيمية / دور الضباط', lat: 30.5260, lng: 47.8040, baseSqmUsd: 1180, avgRentUsd: 650, category: 'neighborhood' },
  { name: 'الطويسة', lat: 30.5148, lng: 47.8124, baseSqmUsd: 1150, avgRentUsd: 650, category: 'neighborhood' },
  { name: 'الجبيلة', lat: 30.5430, lng: 47.8170, baseSqmUsd: 1100, avgRentUsd: 600, category: 'neighborhood' },
  { name: 'مجمع الجوهرة السكني', lat: 30.5318, lng: 47.7985, baseSqmUsd: 1050, avgRentUsd: 600, category: 'compound' },
  { name: 'مدينة عين البصرة', lat: 30.4820, lng: 47.7450, baseSqmUsd: 1000, avgRentUsd: 550, category: 'compound' },
  { name: 'مجمع مدينة شط العرب', lat: 30.5562, lng: 47.8540, baseSqmUsd: 1000, avgRentUsd: 550, category: 'compound' },
  { name: 'مجمع الأمل السكني', lat: 30.4712, lng: 47.7618, baseSqmUsd: 980, avgRentUsd: 520, category: 'compound' },
  { name: 'الجنينة', lat: 30.5355, lng: 47.8112, baseSqmUsd: 950, avgRentUsd: 500, category: 'neighborhood' },
  { name: 'مجمع النرجس السكني', lat: 30.5210, lng: 47.8720, baseSqmUsd: 920, avgRentUsd: 500, category: 'compound' },
  { name: 'شط العرب / التنومة', lat: 30.5490, lng: 47.8650, baseSqmUsd: 820, avgRentUsd: 450, category: 'neighborhood' },
  { name: 'الزبير', lat: 30.3916, lng: 47.7019, baseSqmUsd: 700, avgRentUsd: 380, category: 'neighborhood' },
  { name: 'أبي الخصيب / حمدان', lat: 30.4510, lng: 47.9250, baseSqmUsd: 620, avgRentUsd: 350, category: 'neighborhood' },
];

export function findBasraDistrict(name: string): BasraDistrict {
  const clean = (name || '').trim();
  return (
    BASRA_DISTRICTS.find((d) => clean.includes(d.name) || d.name.includes(clean)) ||
    BASRA_DISTRICTS[8] // افتراضي: مجمع الجوهرة السكني
  );
}

export function getDeedMultiplier(deed: DeedType, category: 'compound' | 'neighborhood'): number {
  if (deed === 'agricultural') return 0.55;
  if (deed === 'investment_contract') return category === 'compound' ? 1.0 : 0.9;
  return category === 'compound' ? 1.04 : 1.0;
}

export async function notifyLead(payload: {
  category: string;
  summary: string;
  phone: string;
  extra?: string;
}) {
  try {
    await fetch('/api/notify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    // لا نعطل تجربة المستخدم أبداً إذا تأخر الإشعار
  }
}