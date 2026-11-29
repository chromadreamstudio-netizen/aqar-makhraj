export interface BasraDistrict {
  name: string;
  lat: number;
  lng: number;
  baseSqmUsd: number; // متوسط سعر المتر الجاهز بالدولار (تقريبي لسوق البصرة)
  avgRentUsd: number; // متوسط الإيجار الشهري لشقة مجددة بالدولار
  category: 'compound' | 'neighborhood';
}

export const ADMIN_WHATSAPP = '9647726394755';
export const USD_TO_IQD_MARKET = 1500; // سعر الصرف السوقي التقريبي للعرض الإرشادي

export const BASRA_DISTRICTS: BasraDistrict[] = [
  { name: 'الجزائر', lat: 30.5092, lng: 47.8265, baseSqmUsd: 1350, avgRentUsd: 800, category: 'neighborhood' },
  { name: 'البراضعية', lat: 30.4935, lng: 47.8482, baseSqmUsd: 1200, avgRentUsd: 700, category: 'neighborhood' },
  { name: 'الطويسة', lat: 30.5148, lng: 47.8124, baseSqmUsd: 1150, avgRentUsd: 650, category: 'neighborhood' },
  { name: 'العشار', lat: 30.5174, lng: 47.8358, baseSqmUsd: 1250, avgRentUsd: 650, category: 'neighborhood' },
  { name: 'الجبيلة', lat: 30.5430, lng: 47.8170, baseSqmUsd: 1100, avgRentUsd: 600, category: 'neighborhood' },
  { name: 'الحكيمية / دور الضباط', lat: 30.5260, lng: 47.8040, baseSqmUsd: 1180, avgRentUsd: 650, category: 'neighborhood' },
  { name: 'مجمع الجوهرة السكني', lat: 30.5318, lng: 47.7985, baseSqmUsd: 1050, avgRentUsd: 600, category: 'compound' },
  { name: 'مجمع الأمل السكني', lat: 30.4712, lng: 47.7618, baseSqmUsd: 950, avgRentUsd: 520, category: 'compound' },
  { name: 'مدينة عين البصرة', lat: 30.4820, lng: 47.7450, baseSqmUsd: 1000, avgRentUsd: 550, category: 'compound' },
  { name: 'مجمع الرفاه السكني', lat: 30.5480, lng: 47.7820, baseSqmUsd: 1080, avgRentUsd: 600, category: 'compound' },
  { name: 'مجمع النرجس السكني', lat: 30.5210, lng: 47.8720, baseSqmUsd: 920, avgRentUsd: 500, category: 'compound' },
  { name: 'شط العرب / التنومة', lat: 30.5562, lng: 47.8540, baseSqmUsd: 880, avgRentUsd: 480, category: 'neighborhood' },
  { name: 'الجنينة', lat: 30.5355, lng: 47.8112, baseSqmUsd: 950, avgRentUsd: 500, category: 'neighborhood' },
  { name: 'أبي الخصيب / حمدان', lat: 30.4510, lng: 47.9250, baseSqmUsd: 700, avgRentUsd: 380, category: 'neighborhood' },
  { name: 'الزبير', lat: 30.3916, lng: 47.7019, baseSqmUsd: 720, avgRentUsd: 400, category: 'neighborhood' },
];

export function findBasraDistrict(name: string): BasraDistrict {
  const clean = (name || '').trim();
  return (
    BASRA_DISTRICTS.find((d) => clean.includes(d.name) || d.name.includes(clean)) ||
    BASRA_DISTRICTS[6] // افتراضي: مجمع الجوهرة السكني
  );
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