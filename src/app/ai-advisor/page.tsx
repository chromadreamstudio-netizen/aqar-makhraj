'use client';

import { useState } from 'react';
import Link from 'next/link';
import Navbar from '../../components/Navbar';
import { supabase } from '../../lib/supabase';
import {
  ADMIN_WHATSAPP,
  BASRA_DISTRICTS,
  DEED_OPTIONS,
  USD_TO_IQD_MARKET,
  findBasraDistrict,
  getDeedMultiplier,
  notifyLead,
} from '../../lib/basraData';
import type { DeedType } from '../../lib/basraData';

export default function AiAdvisorPage() {
  const [step, setStep] = useState(1);

  const [district, setDistrict] = useState(BASRA_DISTRICTS[8].name);
  const [deedType, setDeedType] = useState<DeedType>('investment_contract');
  const [mapsLink, setMapsLink] = useState('');
  const [locationObj, setLocationObj] = useState<{ lat: number; lng: number } | null>(null);
  const [locationStatus, setLocationStatus] = useState('اختياري: يمكنك التقاط موقع العقار لرفع دقة التقييم');

  const [propertyType, setPropertyType] = useState('apartment');
  const [condition, setCondition] = useState('finished');
  const [space, setSpace] = useState('120');
  const [rooms, setRooms] = useState('3');
  const [floor, setFloor] = useState('الثاني');
  const [direction, setDirection] = useState('ركن / واجهتين');
  const [details, setDetails] = useState('');

  const [phone, setPhone] = useState('');
  const [loadingMessage, setLoadingMessage] = useState('جاري قراءة مؤشر أسعار أحياء البصرة...');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [minPriceUsd, setMinPriceUsd] = useState<number>(0);
  const [maxPriceUsd, setMaxPriceUsd] = useState<number>(0);
  const [midPriceUsd, setMidPriceUsd] = useState<number>(0);
  const [potentialPrice, setPotentialPrice] = useState<number>(0);
  const [expectedRent, setExpectedRent] = useState<number>(0);

  const handleGetLocation = () => {
    setLocationStatus('جاري التقاط الإحداثيات ⏳...');
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocationObj({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
          setLocationStatus('✅ تم التقاط إحداثيات العقار بنجاح');
        },
        () => {
          setLocationStatus('تعذّر التقاط الموقع تلقائياً — يكفي اختيار المنطقة أعلاه.');
        }
      );
    } else {
      setLocationStatus('المتصفح لا يدعم تحديد الموقع التلقائي.');
    }
  };

  const calculateValuation = () => {
    const dist = findBasraDistrict(district);
    const area = Math.max(20, Number(space) || 100);

    let typeMultiplier = 1.0;
    if (propertyType === 'villa') typeMultiplier = 1.1;
    else if (propertyType === 'commercial') typeMultiplier = 1.45;
    else if (propertyType === 'land') typeMultiplier = 0.72;

    let condMultiplier = 1.0;
    if (condition === 'skeleton') condMultiplier = 0.65;
    else if (condition === 'old') condMultiplier = propertyType === 'villa' ? 0.82 : 0.78;
    else if (condition === 'vip') condMultiplier = 1.14;

    const deedMultiplier = getDeedMultiplier(deedType, dist.category);
    const dirMultiplier = direction === 'ركن / واجهتين' ? 1.05 : 1.0;

    const mid = Math.round(
      area * dist.baseSqmUsd * typeMultiplier * condMultiplier * deedMultiplier * dirMultiplier
    );
    const minVal = Math.round(mid * 0.92);
    const maxVal = Math.round(mid * 1.08);
    const upgraded = Math.round(
      area * dist.baseSqmUsd * typeMultiplier * 1.14 * deedMultiplier * dirMultiplier
    );
    const rentEst = Math.round(
      dist.avgRentUsd * (area / 120) * (condition === 'old' ? 0.65 : condition === 'vip' ? 1.2 : 1.0)
    );

    setMidPriceUsd(mid);
    setMinPriceUsd(minVal);
    setMaxPriceUsd(maxVal);
    setPotentialPrice(upgraded);
    setExpectedRent(Math.max(250, rentEst));
  };

  const startAnalysis = (e: React.FormEvent) => {
    e.preventDefault();
    if (!space || Number(space) < 20) return alert('يرجى إدخال مساحة صحيحة (20م² فأكثر).');

    calculateValuation();
    setStep(2);

    setTimeout(() => setLoadingMessage(`🔍 تحليل متوسط سعر المتر ونوع السند في ${district}...`), 650);
    setTimeout(() => setLoadingMessage('📐 احتساب المساحة، حالة البناء، وعائد الإيجار المتوقع...'), 1400);
    setTimeout(() => setStep(3), 2200);
  };

  const selectedDeedLabel = DEED_OPTIONS.find((d) => d.id === deedType)?.label || deedType;

  const submitLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.trim()) return alert('يرجى إدخال رقم الواتساب لفتح التقرير.');
    setIsSubmitting(true);

    const fullDetails = `نوع السند: ${selectedDeedLabel}${details.trim() ? ` | ${details.trim()}` : ''}`;

    const { error } = await supabase.from('valuation_leads').insert([
      {
        district,
        property_type: propertyType,
        condition,
        area_sqm: Number(space) || 0,
        rooms,
        floor,
        direction,
        maps_link: mapsLink.trim() || null,
        gps_lat: locationObj?.lat || null,
        gps_lng: locationObj?.lng || null,
        details: fullDetails,
        estimated_price_usd: midPriceUsd,
        potential_price_usd: potentialPrice,
        phone_number: phone.trim(),
      },
    ]);

    if (!error) {
      await notifyLead({
        category: '🎯 تقييم ذكي لعقار بالبصرة (Lead)',
        summary: `${district} | ${selectedDeedLabel} | ${space}م² | النطاق: $${minPriceUsd.toLocaleString()} - $${maxPriceUsd.toLocaleString()}`,
        extra: `الحالة: ${condition} | الإيجار المتوقع: $${expectedRent}/شهر`,
        phone: phone.trim(),
      });
    }

    setIsSubmitting(false);
    setStep(4);
  };

  const minIqdMillion = Math.round((minPriceUsd * USD_TO_IQD_MARKET) / 1_000_000);
  const maxIqdMillion = Math.round((maxPriceUsd * USD_TO_IQD_MARKET) / 1_000_000);
  const potentialIqdMillion = Math.round((potentialPrice * USD_TO_IQD_MARKET) / 1_000_000);

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 font-sans pb-16" dir="rtl">
      <Navbar />

      <div className="max-w-4xl mx-auto px-4 pt-10">
        <div className="bg-white p-6 sm:p-10 rounded-3xl shadow-xl border border-slate-200">
          {step === 1 && (
            <div>
              <div className="text-center mb-8">
                <span className="bg-emerald-100 text-emerald-800 px-4 py-1.5 rounded-full text-xs font-extrabold inline-block mb-3">
                  مؤشر أسعار البصرة المحدّث 2026
                </span>
                <h1 className="text-2xl sm:text-4xl font-black text-slate-900 mb-3">
                  اكتشف النطاق السعري الحقيقي لعقارك في البصرة
                </h1>
                <p className="text-slate-600 text-sm sm:text-base font-medium">
                  تحليل فوري يأخذ بالحسبان المنطقة، نوع السند (طابو صرف / استثماري / زراعي)، حالة البناء، وعائد الإيجار.
                </p>
              </div>

              <form onSubmit={startAnalysis} className="space-y-6">
                <div className="bg-slate-50 p-5 sm:p-6 rounded-2xl border border-slate-200 space-y-4">
                  <div className="text-xs font-extrabold text-emerald-700">1. الموقع ونوع السند في البصرة</div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">المنطقة أو المجمع السكني</label>
                      <select
                        value={district}
                        onChange={(e) => {
                          const val = e.target.value;
                          setDistrict(val);
                          const d = findBasraDistrict(val);
                          setDeedType(d.category === 'compound' ? 'investment_contract' : 'tapu_sirf');
                        }}
                        className="w-full p-3.5 rounded-xl bg-white border border-slate-300 font-bold text-sm outline-none focus:border-emerald-600"
                      >
                        {BASRA_DISTRICTS.map((d) => (
                          <option key={d.name} value={d.name}>
                            {d.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">نوع السند القانوني</label>
                      <select
                        value={deedType}
                        onChange={(e) => setDeedType(e.target.value as DeedType)}
                        className="w-full p-3.5 rounded-xl bg-white border border-slate-300 font-bold text-sm outline-none focus:border-emerald-600"
                      >
                        {DEED_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={handleGetLocation}
                      className="bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 py-3 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2"
                    >
                      <span>📍</span> التقط موقعي الحالي (GPS)
                    </button>
                    <input
                      type="url"
                      value={mapsLink}
                      onChange={(e) => setMapsLink(e.target.value)}
                      placeholder="أو الصق رابط خرائط جوجل (اختياري)"
                      className="p-3 rounded-xl bg-white border border-slate-200 text-xs font-semibold outline-none focus:border-emerald-600"
                    />
                  </div>
                  <p className="text-[11px] font-bold text-slate-500 text-center">{locationStatus}</p>
                </div>

                <div className="bg-slate-50 p-5 sm:p-6 rounded-2xl border border-slate-200 space-y-4">
                  <div className="text-xs font-extrabold text-emerald-700">2. مواصفات العقار</div>

                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">نوع العقار</label>
                      <select
                        value={propertyType}
                        onChange={(e) => setPropertyType(e.target.value)}
                        className="w-full p-3 rounded-xl bg-white border border-slate-200 font-bold text-sm"
                      >
                        <option value="apartment">شقة سكنية</option>
                        <option value="villa">بيت / منزل مستقل</option>
                        <option value="commercial">عقار تجاري / محل</option>
                        <option value="land">قطعة أرض سكنية</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">حالة البناء</label>
                      <select
                        value={condition}
                        onChange={(e) => setCondition(e.target.value)}
                        className="w-full p-3 rounded-xl bg-white border border-slate-200 font-bold text-sm"
                      >
                        <option value="skeleton">على الهيكل</option>
                        <option value="old">قديم (يحتاج تجديد)</option>
                        <option value="finished">مكسي حديث وجاهز</option>
                        <option value="vip">VIP ترميم وتسليم مفتاح فاخر</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">المساحة (م²)</label>
                      <input
                        type="number"
                        required
                        min="20"
                        value={space}
                        onChange={(e) => setSpace(e.target.value)}
                        className="w-full p-3 rounded-xl bg-white border border-slate-200 font-bold text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">عدد الغرف</label>
                      <select
                        value={rooms}
                        onChange={(e) => setRooms(e.target.value)}
                        className="w-full p-3 rounded-xl bg-white border border-slate-200 font-bold text-sm"
                      >
                        <option value="1">غرفة وصالة</option>
                        <option value="2">غرفتين</option>
                        <option value="3">3 غرف</option>
                        <option value="4">4 غرف فأكثر</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">الطابق</label>
                      <input
                        type="text"
                        value={floor}
                        onChange={(e) => setFloor(e.target.value)}
                        className="w-full p-3 rounded-xl bg-white border border-slate-200 font-bold text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">الواجهة</label>
                      <select
                        value={direction}
                        onChange={(e) => setDirection(e.target.value)}
                        className="w-full p-3 rounded-xl bg-white border border-slate-200 font-bold text-sm"
                      >
                        <option value="ركن / واجهتين">ركن / واجهتين</option>
                        <option value="واجهة واحدة">واجهة واحدة</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">ميزات إضافية (اختياري)</label>
                    <input
                      type="text"
                      value={details}
                      onChange={(e) => setDetails(e.target.value)}
                      placeholder="عرض الشارع، طاقة شمسية، قرب شارع رئيسي..."
                      className="w-full p-3 rounded-xl bg-white border border-slate-200 font-medium text-sm"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full bg-slate-900 hover:bg-emerald-600 text-white py-4 rounded-2xl text-lg font-extrabold transition-all shadow-lg"
                >
                  ⚡ احسب النطاق السعري الآن
                </button>
              </form>
            </div>
          )}

          {step === 2 && (
            <div className="py-16 text-center flex flex-col items-center">
              <div className="w-24 h-24 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin mb-6" />
              <h2 className="text-2xl font-black text-slate-900 mb-2">جاري تجهيز تقرير البصرة...</h2>
              <p className="text-emerald-700 font-bold text-sm">{loadingMessage}</p>
            </div>
          )}

          {step === 3 && (
            <div className="text-center py-6 max-w-md mx-auto">
              <div className="text-5xl mb-4">🎯</div>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mb-3">التقرير المالي جاهز!</h2>
              <p className="text-slate-600 text-sm font-medium mb-6 leading-relaxed">
                أدخل رقم الواتساب الخاص بك لعرض <strong>النطاق السعري العادل بالدولار والدينار العراقي فوراً على الشاشة</strong> مع تحليل الإيجار والتجديد.
              </p>

              <form onSubmit={submitLead} className="space-y-4">
                <input
                  type="tel"
                  required
                  dir="ltr"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+964 77..."
                  className="w-full p-4 rounded-xl bg-slate-50 border-2 border-slate-200 focus:border-emerald-600 text-center text-lg font-bold outline-none"
                />
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-4 rounded-xl text-base font-extrabold shadow-lg transition-all"
                >
                  {isSubmitting ? 'جاري فتح التقرير...' : 'افتح التقرير والنطاق السعري الآن 🔓'}
                </button>
              </form>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-6">
              <div className="text-center">
                <div className="text-5xl mb-3">📈</div>
                <h2 className="text-2xl sm:text-3xl font-black text-slate-900">تقرير التقييم المبدئي — {district}</h2>
                <p className="text-emerald-600 text-xs sm:text-sm font-bold mt-1">
                  {selectedDeedLabel} • المساحة: {space}م² • نطاق استرشادي وفق متوسط سوق البصرة
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-slate-900 text-white p-6 rounded-2xl text-center">
                  <p className="text-xs text-slate-400 font-bold mb-1">النطاق السعري العادل اليوم</p>
                  <p className="text-2xl sm:text-3xl font-black text-emerald-400" dir="ltr">
                    ${minPriceUsd.toLocaleString()} - ${maxPriceUsd.toLocaleString()}
                  </p>
                  <p className="text-xs text-slate-300 mt-1 font-semibold">
                    بين {minIqdMillion.toLocaleString()} و {maxIqdMillion.toLocaleString()} مليون د.ع
                  </p>
                </div>
                <div className="bg-emerald-50 border border-emerald-200 p-6 rounded-2xl text-center">
                  <p className="text-xs text-emerald-800 font-bold mb-1">متوسط الإيجار الشهري المتوقع</p>
                  <p className="text-3xl font-black text-emerald-700" dir="ltr">
                    ~ ${expectedRent.toLocaleString()} / شهر
                  </p>
                  <p className="text-xs text-emerald-700/80 mt-1 font-semibold">يرتفع بالترميم وتسليم مفتاح الحديث والأثاث للـ VIP</p>
                </div>
              </div>

              <div className="bg-blue-50 border border-blue-100 p-5 rounded-2xl text-sm text-slate-800 leading-relaxed font-medium">
                {condition === 'skeleton' || condition === 'old' ? (
                  <>
                    💡 <strong>فرصة مضاعفة الربح:</strong> ترميم وتسليم مفتاح أو تجديد هذا العقار قد يرفع قيمته السوقية في {district} إلى قرابة{' '}
                    <strong className="text-emerald-700">
                      ${potentialPrice.toLocaleString()} ({potentialIqdMillion} مليون د.ع)
                    </strong>{' '}
                    ويضاعف إيجاره الشهري لموظفي الشركات النفطية.
                  </>
                ) : (
                  <>
                    💡 <strong>توصية المستشار:</strong> عقارك جاهز وذو قيمة ممتازة في {district}. يمكنك عرضه على خريطة الإيجارات للمهندسين والشركات، أو استخدام محرك المراوس أو البيع الصامت لتسييله بسرعة دون إزعاج الدلالين.
                  </>
                )}
              </div>

              <p className="text-[11px] text-slate-400 text-center font-medium">
                * ملاحظة: يختلف السعر الفعلي بنسبة 5%–10% حسب عرض الشارع، عمر البناء الدقيق، وجودة الترميم وتسليم مفتاح. للتسعير الدقيق المجاني تواصل مع فريقنا بالواتساب.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <Link
                  href="/services"
                  className="text-center bg-slate-900 hover:bg-emerald-600 text-white py-3.5 px-4 rounded-xl font-extrabold text-xs sm:text-sm transition-all"
                >
                  🛠️ احسب تكلفة البناء والترميم والطاقة
                </Link>
                <Link
                  href="/add"
                  className="text-center bg-emerald-600 hover:bg-emerald-700 text-white py-3.5 px-4 rounded-xl font-extrabold text-xs sm:text-sm transition-all"
                >
                  🏠 اعرضه على خريطة البصرة
                </Link>
                <a
                  href={`https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent(
                    `مرحباً عقار مخرج، قيّمت عقاري في ${district} (${selectedDeedLabel}، ${space}م²) وظهر النطاق بين ${minPriceUsd}$ و${maxPriceUsd}$ وأريد استشارة دقيقة.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-center bg-slate-100 hover:bg-slate-200 text-slate-900 py-3.5 px-4 rounded-xl font-extrabold text-xs sm:text-sm transition-all"
                >
                  💬 استشارة فورية بالواتساب
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}