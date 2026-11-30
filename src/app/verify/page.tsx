'use client';

import { useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import {
  ADMIN_WHATSAPP,
  BASRA_DISTRICTS,
  DEED_OPTIONS,
  DeedType,
  USD_TO_IQD_MARKET,
  findBasraDistrict,
  getDeedMultiplier,
  notifyLead,
} from '@/lib/basraData';

interface RiskResult {
  score: number;
  level: 'low' | 'medium' | 'high';
  levelLabel: string;
  fairMinUsd: number;
  fairMaxUsd: number;
  askingUsd: number;
  findings: string[];
}

export default function VerifyPage() {
  const [districtName, setDistrictName] = useState(BASRA_DISTRICTS[0].name);
  const [deedType, setDeedType] = useState<DeedType>('tapu_sirf');
  const [areaSqm, setAreaSqm] = useState('150');
  const [askingPrice, setAskingPrice] = useState('160000');
  const [currency, setCurrency] = useState<'USD' | 'IQD'>('USD');

  const [fileName, setFileName] = useState('');
  const [filePreview, setFilePreview] = useState('');
  const [fileQualityNote, setFileQualityNote] = useState('');

  const [urgentDeposit, setUrgentDeposit] = useState(false);
  const [heirsOrProxy, setHeirsOrProxy] = useState(false);
  const [unmatchedName, setUnmatchedName] = useState(false);
  const [narrowOrDispute, setNarrowOrDispute] = useState(false);

  const [result, setResult] = useState<RiskResult | null>(null);

  // نموذج طلب التقرير المعتمد المدفوع (75$ - 100$)
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [propertyAddress, setPropertyAddress] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const url = URL.createObjectURL(file);
    setFilePreview(url);
    if (file.size < 45 * 1024) {
      setFileQualityNote(' دقة صورة السند منخفضة جدا  ينصح بتصوير السند كاملا بإضاءة واضحة لكشف أي كشط أو تلاعب.');
    } else {
      setFileQualityNote(' تم استلام صورة السند للفحص الأولي (تبقى الصورة محمية بخصوصية على جهازك).');
    }
  };

  const runRiskAnalysis = (e: React.FormEvent) => {
    e.preventDefault();
    const district = findBasraDistrict(districtName);
    const area = Math.max(40, Number(areaSqm) || 150);
    const rawPrice = Math.max(1, Number(askingPrice) || 0);
    const iqdAmount = rawPrice < 10000 ? rawPrice * 1000000 : rawPrice;
    const askingUsd = currency === 'USD' ? rawPrice : Math.round(iqdAmount / USD_TO_IQD_MARKET);

    const mult = getDeedMultiplier(deedType, district.category);
    const fairCenter = Math.round(district.baseSqmUsd * area * mult);
    const fairMinUsd = Math.round(fairCenter * 0.88);
    const fairMaxUsd = Math.round(fairCenter * 1.14);

    let score = 14;
    const findings: string[] = [];

    if (deedType === 'agricultural') {
      score += 28;
      findings.push(' سند زراعي (سند 25): خطورة مرتفعة لاحتمال التجاوز أو التضارب أو صعوبة التمويل يجب مطابقة خارطة البلدية وعدم وجود استملاك قبل العربون.');
    } else if (deedType === 'investment_contract') {
      score += 12;
      findings.push('ℹ عقد مجمع استثماري: يجب التأكد من وصولات التسديد المباشرة داخل مقر الشركة المطورة وخلو الوحدة من متأخرات أو غرامات.');
    } else {
      findings.push(' طابو صرف: أعلى فئة أمان قانوني ويبقى التحقق من عدم وجود حجز أو إشارة أو بيع سابق شرطا أساسيا قبل الدفع.');
    }

    const ratio = askingUsd / Math.max(1, fairCenter);
    if (ratio < 0.72) {
      score += 26;
      findings.push(` تحذير سعر منخفض بشكل مريب: السعر المطلوب ($${askingUsd.toLocaleString('en-US')}) أقل بكثير من النطاق العادل للمنطقة  غالبا يخفي مشكلة سند ورثة أو محاولة احتيال عربون.`);
    } else if (ratio > 1.24) {
      score += 18;
      findings.push(` تنبيه تضخيم سعر: السعر المطلوب أعلى بوضوح من متوسط ${district.name} ($${fairMinUsd.toLocaleString('en-US')}  $${fairMaxUsd.toLocaleString('en-US')}) لديك مجال قوي للتفاوض.`);
    } else {
      findings.push(` السعر ضمن النطاق المنطقي لمنطقة ${district.name} حسب نوع السند والمساحة.`);
    }

    if (urgentDeposit) {
      score += 18;
      findings.push(' الضغط لدفع عربون مستعجل هو العلامة رقم 1 في عمليات النصب العقاري  لا تدفع دينارا قبل التحقق.');
    }
    if (heirsOrProxy) {
      score += 16;
      findings.push(' الوكالات القديمة وملفات الورثة تتطلب فحص صحة الصدور والتأكد من عدم وفاة الموكل أو إلغاء الوكالة.');
    }
    if (unmatchedName) {
      score += 22;
      findings.push(' اختلاف اسم المستلم عن الاسم المذكور بالسند يرفع خطر النصب إلى الدرجة القصوى.');
    }
    if (narrowOrDispute) {
      score += 15;
      findings.push(' وجود شك بتجاوز أو نزاع أو ضيق شارع يؤثر بشدة على قانونية العقار وسهولة إعادة بيعه.');
    }
    if (!fileName) {
      findings.push('ℹ لم ترفق صورة سند بعد  طلب صورة السند كاملة من البائع هو أول اختبار لجديته.');
    }

    score = Math.min(98, score);
    const level: 'low' | 'medium' | 'high' = score >= 60 ? 'high' : score >= 35 ? 'medium' : 'low';
    const levelLabel =
      level === 'high'
        ? 'خطورة مرتفعة  أوقف العربون فورا!'
        : level === 'medium'
        ? 'خطورة متوسطة  يلزم تدقيق قبل التوقيع'
        : 'مؤشر مبدئي مطمئن  استكمل المطابقة الرسمية';

    setResult({
      score,
      level,
      levelLabel,
      fairMinUsd,
      fairMaxUsd,
      askingUsd,
      findings,
    });
  };

  const handleCertifiedOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientPhone.trim()) return;
    setSubmitting(true);

    const summary = `طلب تقرير الأمان المعتمد قبل العربون | المنطقة: ${districtName} | السند: ${deedType} | المساحة: ${areaSqm}م | السعر: ${askingPrice} ${currency} | مؤشر الخطورة: ${result?.score ?? '-'}%`;
    await notifyLead({
      category: ' شبكة الثقة  تقرير أمان مدفوع (75$100$)',
      summary,
      phone: clientPhone.trim(),
      extra: `الاسم: ${clientName || 'غير محدد'} | العنوان/تفاصيل العقار: ${propertyAddress || '-'}`,
    });

    setSubmitting(false);
    setSubmitted(true);
  };

  const waUrl = `https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent(
    `السلام عليكم فريق شبكة الثقة في عقار مخرج \nأريد طلب تقرير الأمان المعتمد قبل العربون:\n- المنطقة: ${districtName}\n- المساحة: ${areaSqm}م\n- السعر المطلوب: ${askingPrice} ${currency}\n- مؤشر الخطورة المبدئي: ${result?.score ?? '-'}%\n- الاسم: ${clientName}`
  )}`;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar />

      {/* HERO */}
      <section className="bg-slate-950 text-white py-12 sm:py-16 border-b border-slate-800">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center">
          <span className="inline-flex items-center gap-2 bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 px-4 py-1.5 rounded-full text-xs font-black mb-4">
             شبكة الثقة  مكافحة الغش والتزوير العقاري في العراق
          </span>
          <h1 className="text-3xl sm:text-5xl font-black leading-tight mb-4">
            افحص أمان العقار والسند <span className="text-amber-400">قبل دفع العربون</span>
          </h1>
          <p className="text-slate-300 text-sm sm:text-lg max-w-2xl mx-auto">
            المستوى 1: فحص استرشادي فوري ومجاني يكشف فخ السعر ومخاطر السند.
            المستوى 2: تقرير أمان معتمد (كشف موقعي مصور + مراجعة محام عقاري بالبصرة) يحميك من خسارة عشرات الآلاف.
          </p>
        </div>
      </section>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* LEFT: FREE PRELIMINARY SCAN FORM */}
        <form
          onSubmit={runRiskAnalysis}
          className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-5"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-xl font-black text-slate-900">1. الفحص الأولي المجاني (30 ثانية)</h2>
              <p className="text-xs text-slate-500 mt-1">أدخل بيانات العقار وارفع صورة السند اختياريا لاستخراج درجة الخطورة</p>
            </div>
            <span className="bg-emerald-50 text-emerald-700 text-xs font-black px-3 py-1 rounded-full">مجاني</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-extrabold text-slate-700 mb-1.5">المنطقة أو المجمع في البصرة</label>
              <select
                value={districtName}
                onChange={(e) => setDistrictName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-3 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {BASRA_DISTRICTS.map((d) => (
                  <option key={d.name} value={d.name}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-extrabold text-slate-700 mb-1.5">نوع السند المعروض</label>
              <select
                value={deedType}
                onChange={(e) => setDeedType(e.target.value as DeedType)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-3 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {DEED_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-extrabold text-slate-700 mb-1.5">المساحة (متر مربع)</label>
              <input
                type="number"
                min={40}
                max={2000}
                value={areaSqm}
                onChange={(e) => setAreaSqm(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-3 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold text-slate-700 mb-1.5">السعر المطلوب من البائع</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  min={1}
                  value={askingPrice}
                  onChange={(e) => setAskingPrice(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-3 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as 'USD' | 'IQD')}
                  className="rounded-xl border border-slate-300 px-3 py-3 text-sm font-black bg-slate-50"
                >
                  <option value="USD">دولار $</option>
                  <option value="IQD">مليون د.ع</option>
                </select>
              </div>
            </div>
          </div>

          {/* TAPU IMAGE UPLOAD */}
          <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-4">
            <label className="block text-xs font-black text-slate-800 mb-2">
               ارفع صورة سند الطابو أو عقد المجمع للفحص البصري الأولي (اختياري)
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="block w-full text-xs text-slate-600 file:ml-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-black file:bg-emerald-600 file:text-white hover:file:bg-emerald-700 cursor-pointer"
            />
            {fileQualityNote && (
              <p className="text-xs font-bold text-slate-700 mt-2">{fileQualityNote}</p>
            )}
            {filePreview && (
              <img
                src={filePreview}
                alt="معاينة السند"
                className="mt-3 max-h-40 rounded-xl border border-slate-200 object-contain bg-white"
              />
            )}
          </div>

          {/* RED FLAGS CHECKLIST */}
          <div>
            <div className="text-xs font-black text-slate-800 mb-2.5">
               هل لاحظت أيا من علامات الخطر التالية في الصفقة
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs font-bold text-slate-700">
              <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer">
                <input type="checkbox" checked={urgentDeposit} onChange={(e) => setUrgentDeposit(e.target.checked)} className="mt-0.5 accent-emerald-600" />
                <span>البائع يضغط لدفع عربون مستعجل قبل فحص الأوراق</span>
              </label>
              <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer">
                <input type="checkbox" checked={heirsOrProxy} onChange={(e) => setHeirsOrProxy(e.target.checked)} className="mt-0.5 accent-emerald-600" />
                <span>البيع بوكالة قديمة أو يوجد ورثة متعددون</span>
              </label>
              <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer">
                <input type="checkbox" checked={unmatchedName} onChange={(e) => setUnmatchedName(e.target.checked)} className="mt-0.5 accent-emerald-600" />
                <span>اسم البائع أو المستلم مختلف عن الاسم في السند</span>
              </label>
              <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer">
                <input type="checkbox" checked={narrowOrDispute} onChange={(e) => setNarrowOrDispute(e.target.checked)} className="mt-0.5 accent-emerald-600" />
                <span>شك بوجود تجاوز أو نزاع أو إشارة حجز</span>
              </label>
            </div>
          </div>

          <button
            type="submit"
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black py-4 rounded-2xl text-base shadow-lg shadow-emerald-600/20 transition"
          >
             احسب درجة الخطورة (Risk Score) الآن مجانا
          </button>

          <p className="text-[11px] text-slate-500 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-200">
            <strong>إخلاء مسؤولية قانوني:</strong> الفحص الآلي الأولي أداة استرشادية لتنبيه المشتري إلى مؤشرات الخطر السعرية والوثائقية فقط ولا يعد بديلا رسميا عن المطابقة في دائرة التسجيل العقاري المختصة.
          </p>
        </form>

        {/* RIGHT: RISK RESULT + PAID CERTIFIED REPORT CONVERSION */}
        <div className="lg:col-span-5 space-y-6">
          {result ? (
            <div className="bg-white rounded-3xl p-6 border-2 border-slate-200 shadow-lg">
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-black text-slate-500">نتيجة الفحص الأولي</span>
                <span
                  className={`text-xs font-black px-3 py-1 rounded-full ${
                    result.level === 'high'
                      ? 'bg-red-100 text-red-700'
                      : result.level === 'medium'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {result.levelLabel}
                </span>
              </div>

              <div className="flex items-end gap-3 mb-3">
                <div
                  className={`text-5xl font-black ${
                    result.level === 'high'
                      ? 'text-red-600'
                      : result.level === 'medium'
                      ? 'text-amber-600'
                      : 'text-emerald-600'
                  }`}
                >
                  {result.score}%
                </div>
                <div className="text-xs font-bold text-slate-500 pb-2">مؤشر الخطورة التقديري (Risk Score)</div>
              </div>

              <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden mb-5">
                <div
                  className={`h-full transition-all duration-500 ${
                    result.level === 'high'
                      ? 'bg-red-500'
                      : result.level === 'medium'
                      ? 'bg-amber-500'
                      : 'bg-emerald-500'
                  }`}
                  style={{ width: `${result.score}%` }}
                />
              </div>

              <div className="grid grid-cols-2 gap-3 bg-slate-50 rounded-2xl p-3.5 mb-5 text-xs">
                <div>
                  <div className="text-slate-500 font-bold">السعر المطلوب</div>
                  <div className="text-slate-900 font-black text-base mt-0.5">
                    ${result.askingUsd.toLocaleString('en-US')}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 font-bold">النطاق العادل بالمنطقة</div>
                  <div className="text-emerald-700 font-black text-sm mt-0.5">
                    ${result.fairMinUsd.toLocaleString('en-US')}  ${result.fairMaxUsd.toLocaleString('en-US')}
                  </div>
                </div>
              </div>

              <div className="space-y-2.5 text-xs text-slate-700 leading-relaxed">
                {result.findings.map((f, idx) => (
                  <div key={idx} className="bg-slate-50 p-3 rounded-xl border border-slate-100 font-semibold">
                    {f}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-3xl p-6 border border-slate-200 text-center">
              <div className="text-4xl mb-3"></div>
              <h3 className="font-black text-slate-900 text-lg mb-2">نتيجة الفحص تظهر هنا فورا</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                املأ بيانات العقار على اليمين لنحسب لك فورا مدى عدالة السعر في منطقتك بالبصرة ومستوى المخاطر المحتملة قبل أن تدفع العربون.
              </p>
            </div>
          )}

          {/* LEVEL 2: PAID CERTIFIED PRE-DEPOSIT SAFETY REPORT */}
          <div className="bg-slate-950 text-white rounded-3xl p-6 border border-amber-400/40 shadow-xl">
            <div className="flex items-center justify-between mb-3">
              <span className="bg-amber-400 text-slate-950 text-xs font-black px-3 py-1 rounded-full">
                المستوى 2  حماية حقيقية
              </span>
              <span className="text-amber-400 font-black text-lg">75$  100$</span>
            </div>

            <h3 className="text-xl font-black mb-2">
              اطلب تقرير الأمان المعتمد قبل دفع العربون
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed mb-4">
              لا تعتمد على الذكاء الاصطناعي وحده بصفقة قيمتها عشرات الآلاف! فريقنا بالبصرة يجهزلك خلال 2448 ساعة:
            </p>
            <ul className="space-y-1.5 text-xs text-slate-200 font-semibold mb-5">
              <li> كشف موقعي مصور بالفيديو للبيت والشارع والخدمات</li>
              <li> مراجعة قانونية للسند عبر محام عقاري شريك في البصرة</li>
              <li> مطابقة السعر الفعلي والتحقق من عدم وجود نزاعات معلنة</li>
            </ul>

            {submitted ? (
              <div className="bg-emerald-500/15 border border-emerald-400/40 rounded-2xl p-4 text-center space-y-3">
                <div className="font-black text-emerald-300 text-sm">
                   تم استلام طلبك بنجاح وسيصلك تواصل فوري!
                </div>
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black py-3 rounded-xl text-sm transition"
                >
                  أرسل صورة السند الآن على واتساب 
                </a>
              </div>
            ) : (
              <form onSubmit={handleCertifiedOrder} className="space-y-3">
                <input
                  type="text"
                  required
                  placeholder="الاسم الكامل"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3.5 py-3 text-sm text-white placeholder:text-slate-500"
                />
                <input
                  type="tel"
                  required
                  placeholder="رقم الواتساب (مثال: 077xxxxxxxx)"
                  value={clientPhone}
                  onChange={(e) => setClientPhone(e.target.value)}
                  className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3.5 py-3 text-sm text-white placeholder:text-slate-500"
                />
                <input
                  type="text"
                  placeholder="وصف سريع لموقع العقار (اختياري)"
                  value={propertyAddress}
                  onChange={(e) => setPropertyAddress(e.target.value)}
                  className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3.5 py-3 text-sm text-white placeholder:text-slate-500"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 font-black py-3.5 rounded-xl text-sm transition"
                >
                  {submitting ? 'جاري تسجيل الطلب...' : 'احجز تقرير الأمان المعتمد الآن '}
                </button>
              </form>
            )}

            <div className="mt-4 text-center">
              <Link href="/pricing" className="text-xs text-slate-400 hover:text-amber-300 font-bold">
                مكتب عقاري وتحتاج فحوصات مستمرة شاهد باقة PRO 
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}