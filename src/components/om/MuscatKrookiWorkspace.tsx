'use client';

import { useState } from 'react';
import Link from 'next/link';
import MuscatLeafletMap, { type MapPlotItem } from '@/components/om/MuscatLeafletMap';

interface KrookiResult {
  meta: {
    plot_number: string | null;
    phase_block: string | null;
    district: string | null;
    area_sqm: number | null;
    land_use: string | null;
  };
  center: { lat: number; lng: number };
  polygon: [number, number][];
  utm_points: { northing: number; easting: number }[];
  google_maps_url: string;
  build_estimate: {
    builtAreaSqm: number;
    structureOmr: number;
    turnkeyOmr: number;
  };
}

const PRO_CHECKOUT =
  process.env.NEXT_PUBLIC_LEMON_OM_PRO_URL ||
  'https://wa.me/905363191820?text=' +
    encodeURIComponent('السلام عليكم أرغب بالاشتراك في باقة المكتب الذكي (19 ر.ع/شهريا) لمسقط وتفعيل خريطة مكتبي.');

const AGENCY_CHECKOUT =
  process.env.NEXT_PUBLIC_LEMON_OM_AGENCY_URL ||
  'https://wa.me/905363191820?text=' +
    encodeURIComponent('السلام عليكم أرغب بالاشتراك في باقة الوكالات والمطورين (39 ر.ع/شهريا) لمسقط.');

function compressImageToBase64(file: File): Promise<{ base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('تعذر قراءة الصورة.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('ملف الصورة غير صالح.'));
      img.onload = () => {
        const maxSide = 1600;
        let { width, height } = img;
        if (width > maxSide || height > maxSide) {
          const ratio = Math.min(maxSide / width, maxSide / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('تعذر تجهيز الصورة.'));
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.84);
        resolve({ base64: dataUrl.split(',')[1], mimeType: 'image/jpeg' });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export default function MuscatKrookiWorkspace() {
  const [mode, setMode] = useState<'image' | 'manual'>('image');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<KrookiResult | null>(null);
  const [copied, setCopied] = useState(false);

  // حقول الإدخال اليدوي
  const [northing, setNorthing] = useState('2614210');
  const [easting, setEasting] = useState('613840');
  const [district, setDistrict] = useState('المعبيلة الثامنة');
  const [areaSqm, setAreaSqm] = useState('600');
  const [plotNumber, setPlotNumber] = useState('4128');

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoading(true);
    setError(null);
    try {
      const { base64, mimeType } = await compressImageToBase64(file);
      const res = await fetch('/api/om/krooki', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: base64, mimeType }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'تعذرت قراءة الكروكي.');
      setResult(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'حدث خطأ أثناء تحليل الصورة.');
    } finally {
      setLoading(false);
      e.target.value = '';
    }
  }

  async function runManualConvert(customPoints?: { northing: number; easting: number }[]) {
    setLoading(true);
    setError(null);
    try {
      const n = Number(northing);
      const eVal = Number(easting);
      const points = customPoints || [
        { northing: n + 15, easting: eVal - 10 },
        { northing: n + 15, easting: eVal + 10 },
        { northing: n - 15, easting: eVal + 10 },
        { northing: n - 15, easting: eVal - 10 },
      ];
      const res = await fetch('/api/om/krooki', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          points,
          district,
          area_sqm: Number(areaSqm) || 600,
          plot_number: plotNumber,
          land_use: 'سكني',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'الإحداثيات غير صالحة لسلطنة عمان.');
      setResult(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'حدث خطأ أثناء التحويل.');
    } finally {
      setLoading(false);
    }
  }

  function handleCopyWhatsAppCard() {
    if (!result) return;
    const text = [
      ` موقع الأرض على خريطة مسقط (${result.meta.district || 'مسقط'})`,
      result.meta.plot_number ? ` رقم القطعة: ${result.meta.plot_number}` : '',
      result.meta.area_sqm ? ` المساحة: ${result.meta.area_sqm} م` : '',
      ` رابط Google Maps المباشر: ${result.google_maps_url}`,
      ` تقدير بناء فيلا (${result.build_estimate.builtAreaSqm}م): هيكل ~${result.build_estimate.structureOmr.toLocaleString('en-US')} ر.ع | تسليم مفتاح ~${result.build_estimate.turnkeyOmr.toLocaleString('en-US')} ر.ع`,
    ]
      .filter(Boolean)
      .join('\n');
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  const mapPlots: MapPlotItem[] = result
    ? [
        {
          id: 'krooki-result',
          title: `${result.meta.district || 'أرض في مسقط'}${result.meta.plot_number ? `  قطعة ${result.meta.plot_number}` : ''}`,
          district: result.meta.district,
          area_sqm: result.meta.area_sqm,
          plot_number: result.meta.plot_number,
          lat: result.center.lat,
          lng: result.center.lng,
          polygon: result.polygon,
        },
      ]
    : [];

  return (
    <main>
      {/* HERO */}
      <section className="bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-white py-12 sm:py-16 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-5">
            <div className="inline-flex items-center gap-2 bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 px-3.5 py-1.5 rounded-full text-xs font-extrabold">
              <span></span>
              <span>منصة أدوات المكاتب العقارية في مسقط وسلطنة عمان</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-black leading-tight tracking-tight">
              حول صورة <span className="text-emerald-400">الكروكي</span> إلى خريطة قمر صناعي
              ورابط خاص لمكتبك خلال <span className="text-amber-400">10 ثوان</span>
            </h1>

            <p className="text-slate-300 text-base sm:text-lg leading-relaxed font-medium">
              وداعا لإرسال الكروكي ونسخ الإحداثيات يدويا لكل زبون على إنستغرام والواتساب. ارفع صورة الكروكي
              ليقرأها الذكاء الاصطناعي فورا أو احصل على خريطة تفاعلية باسم مكتبك فقط (بدون أي إعلانات لمنافسين).
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href="#krooki"
                className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black px-6 py-3.5 rounded-2xl shadow-lg transition text-sm sm:text-base"
              >
                جرب محول الكروكي مجانا الآن 
              </a>
              <Link
                href="/om/office/muscat-demo"
                className="bg-white/10 hover:bg-white/15 border border-white/20 text-white font-extrabold px-5 py-3.5 rounded-2xl transition text-sm sm:text-base"
              >
                 شاهد نموذج خريطة مكتب حي
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* KROOKI CONVERTER WORKSPACE */}
      <section id="krooki" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* لوحة الإدخال */}
          <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg sm:text-xl font-black text-slate-900">
                محول الكروكي الذكي (UTM 40N)
              </h2>
              <span className="text-[11px] font-black bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-full">
                مجاني للتجربة
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1.5 rounded-2xl">
              <button
                type="button"
                onClick={() => setMode('image')}
                className={`py-2.5 rounded-xl text-xs sm:text-sm font-black transition ${
                  mode === 'image'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                 رفع صورة الكروكي (AI)
              </button>
              <button
                type="button"
                onClick={() => setMode('manual')}
                className={`py-2.5 rounded-xl text-xs sm:text-sm font-black transition ${
                  mode === 'manual'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                 إدخال الإحداثيات يدويا
              </button>
            </div>

            {mode === 'image' ? (
              <div className="space-y-4">
                <label className="block border-2 border-dashed border-emerald-300 hover:border-emerald-500 bg-emerald-50/50 rounded-2xl p-7 text-center cursor-pointer transition">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    disabled={loading}
                    className="hidden"
                  />
                  <div className="text-3xl mb-2"></div>
                  <div className="font-black text-slate-900 text-sm sm:text-base">
                    {loading ? 'جاري قراءة جدول الإحداثيات بالذكاء الاصطناعي...' : 'اضغط هنا لرفع صورة الكروكي'}
                  </div>
                  <div className="text-xs text-slate-500 font-medium mt-1">
                    يقرأ تلقائيا رقم القطعة المساحة وإحداثيات Northing & Easting
                  </div>
                </label>

                <button
                  type="button"
                  disabled={loading}
                  onClick={() => runManualConvert()}
                  className="w-full py-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 font-extrabold text-xs sm:text-sm transition"
                >
                   لا تملك صورة الآن جرب كروكي جاهز (المعبيلة الثامنة)
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-extrabold text-slate-600 mb-1">
                      Northing (الشماليات)
                    </label>
                    <input
                      type="number"
                      value={northing}
                      onChange={(e) => setNorthing(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-bold"
                      placeholder="2614210"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold text-slate-600 mb-1">
                      Easting (الشرقيات)
                    </label>
                    <input
                      type="number"
                      value={easting}
                      onChange={(e) => setEasting(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-bold"
                      placeholder="613840"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-xs font-extrabold text-slate-600 mb-1">المنطقة</label>
                    <input
                      type="text"
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold text-slate-600 mb-1">المساحة م</label>
                    <input
                      type="number"
                      value={areaSqm}
                      onChange={(e) => setAreaSqm(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold text-slate-600 mb-1">رقم القطعة</label>
                    <input
                      type="text"
                      value={plotNumber}
                      onChange={(e) => setPlotNumber(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  disabled={loading}
                  onClick={() => runManualConvert()}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black py-3 rounded-xl text-sm shadow transition"
                >
                  {loading ? 'جاري التحويل...' : 'حدد موقع الأرض على القمر الصناعي'}
                </button>
              </div>
            )}

            {error && (
              <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold rounded-xl p-3.5">
                {error}
              </div>
            )}

            {result && (
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-emerald-700"> تم استخراج الموقع بنجاح</span>
                  <span className="text-[11px] font-mono text-slate-500">
                    {result.center.lat}, {result.center.lng}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-white rounded-xl p-2.5 border border-slate-200">
                    <div className="text-slate-400 font-bold">المنطقة / القطعة</div>
                    <div className="font-black text-slate-900 mt-0.5">
                      {result.meta.district || 'مسقط'}
                      {result.meta.plot_number ? ` (#${result.meta.plot_number})` : ''}
                    </div>
                  </div>
                  <div className="bg-white rounded-xl p-2.5 border border-slate-200">
                    <div className="text-slate-400 font-bold">المساحة / الاستعمال</div>
                    <div className="font-black text-slate-900 mt-0.5">
                      {result.meta.area_sqm ? `${result.meta.area_sqm} م` : ''}  {result.meta.land_use || 'سكني'}
                    </div>
                  </div>
                </div>

                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs space-y-1">
                  <div className="font-black text-amber-900">
                     تقدير بناء فيلا ({result.build_estimate.builtAreaSqm} م بناء):
                  </div>
                  <div className="flex justify-between font-bold text-amber-800">
                    <span>هيكل: ~{result.build_estimate.structureOmr.toLocaleString('en-US')} ر.ع</span>
                    <span>تسليم مفتاح: ~{result.build_estimate.turnkeyOmr.toLocaleString('en-US')} ر.ع</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <a
                    href={result.google_maps_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-center bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs py-2.5 rounded-xl transition"
                  >
                     فتح في Google Maps
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyWhatsAppCard}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs py-2.5 rounded-xl transition"
                  >
                    {copied ? ' تم النسخ للواتساب' : ' نسخ بطاقة للزبون'}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* لوحة الخريطة */}
          <div className="lg:col-span-7 space-y-4">
            <MuscatLeafletMap plots={mapPlots} heightClass="h-[460px] sm:h-[520px]" />

            <div className="bg-emerald-950 text-white rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="font-black text-base">
                  تخيل كل أراضي وفلل مكتبك معروضة على خريطة واحدة باسمك فقط!
                </div>
                <div className="text-xs text-emerald-200 mt-1">
                  رابط نظيف لبايو إنستغرام والواتساب  بدون إعلانات لمكاتب أخرى مع زر تواصل مباشر لرقم مكتبك.
                </div>
              </div>
              <Link
                href="/om/office/muscat-demo"
                className="shrink-0 text-center bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs sm:text-sm px-5 py-3 rounded-xl transition"
              >
                معاينة مكتب تجريبي 
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* PRICING FOR MUSCAT OFFICES */}
      <section id="pricing" className="bg-slate-900 text-white py-14 border-t border-slate-800">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-2xl sm:text-4xl font-black">باقات الاشتراك للمكاتب العقارية في مسقط</h2>
            <p className="text-slate-400 text-sm sm:text-base mt-2">
              اشتراك شهري مرن بالبطاقة البنكية أو Apple Pay  بدون عقود سنوية يمكنك الإلغاء في أي وقت.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {/* PRO */}
            <div className="bg-slate-950 border-2 border-emerald-500 rounded-3xl p-6 sm:p-8 flex flex-col justify-between shadow-2xl">
              <div>
                <div className="inline-block text-xs font-black bg-emerald-500/20 text-emerald-300 px-3 py-1 rounded-full mb-3">
                  الأكثر طلبا في مسقط
                </div>
                <h3 className="text-xl font-black">باقة المكتب الذكي (Pro)</h3>
                <div className="mt-3 flex items-baseline gap-1.5">
                  <span className="text-4xl font-black text-emerald-400">19</span>
                  <span className="text-sm font-bold text-slate-300">ريال عُماني / شهرياً</span>
                </div>
                <div className="text-xs font-extrabold text-emerald-300/90 mt-1" dir="ltr">$49 USD / month — billed securely via Lemon Squeezy
                </div>
                <ul className="mt-6 space-y-3 text-sm text-slate-200 font-medium">
                  <li> رابط خريطة تفاعلية خاصة بمكتبك فقط (بدون منافسين)</li>
                  <li> قراءة وتحويل صور الكروكي بالذكاء الاصطناعي (غير محدود)</li>
                  <li> رسم حدود قطعة الأرض على القمر الصناعي تلقائيا</li>
                  <li> حاسبة تقدير بناء الفيلا بالريال العماني داخل كل عرض</li>
                  <li> زر واتساب مباشر لرقم مكتبك على كل قطعة أرض</li>
                </ul>
              </div>
              <a
                href={PRO_CHECKOUT}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-8 block text-center bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black py-3.5 rounded-2xl transition"
              >
                اشترك وفعل خريطة مكتبك الآن
              </a>
            </div>

            {/* AGENCY */}
            <div className="bg-slate-950/70 border border-slate-700 rounded-3xl p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="inline-block text-xs font-black bg-amber-400/20 text-amber-300 px-3 py-1 rounded-full mb-3">
                  لشركات الوساطة والمطورين
                </div>
                <h3 className="text-xl font-black">باقة الوكالات (Agency)</h3>
                <div className="mt-3 flex items-baseline gap-1.5">
                  <span className="text-4xl font-black text-amber-400">39</span>
                  <span className="text-sm font-bold text-slate-300">ريال عُماني / شهرياً</span>
                </div>
                <div className="text-xs font-extrabold text-amber-300/90 mt-1" dir="ltr">$99 USD / month — billed securely via Lemon Squeezy
                </div>
                <ul className="mt-6 space-y-3 text-sm text-slate-300 font-medium">
                  <li> كل مزايا باقة المكتب الذكي</li>
                  <li> دعم حتى 5 وسطاء ومسوقين تحت نفس خريطة الشركة</li>
                  <li> استيراد سريع لقائمة عروضك ومشاريعك الحالية</li>
                  <li> تقارير شهرية لأكثر المناطق طلبا من زوار رابطك</li>
                  <li> أولوية الدعم الفني والتخصيص عبر الواتساب</li>
                </ul>
              </div>
              <a
                href={AGENCY_CHECKOUT}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-8 block text-center bg-white/10 hover:bg-white/20 border border-white/20 text-white font-black py-3.5 rounded-2xl transition"
              >
                تفعيل باقة الوكالات
              </a>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
