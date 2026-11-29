'use client';

import { useState } from 'react';
import Link from 'next/link';
import Navbar from '../../components/Navbar';
import { supabase } from '../../lib/supabase';
import { ADMIN_WHATSAPP, BASRA_DISTRICTS, notifyLead } from '../../lib/basraData';

export default function SwapPage() {
  const [step, setStep] = useState(1);
  const totalSteps = 3;

  const [currentType, setCurrentType] = useState('شقة في مجمع سكني');
  const [currentLocation, setCurrentLocation] = useState(BASRA_DISTRICTS[6].name);
  const [currentValue, setCurrentValue] = useState('');

  const [desiredType, setDesiredType] = useState('شقة أصغر + استلام فرق كاش');
  const [desiredLocation, setDesiredLocation] = useState(BASRA_DISTRICTS[7].name);
  const [differenceWillingness, setDifferenceWillingness] = useState('أريد استلام فرق نقدي');
  const [notes, setNotes] = useState('');

  const [phoneNumber, setPhoneNumber] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const nextStep = () => {
    if (step === 1 && (!currentLocation.trim() || !currentValue.trim())) {
      return alert('يرجى تحديد موقع وقيمة عقارك/أصلك الحالي.');
    }
    if (step === 2 && !desiredLocation.trim()) {
      return alert('يرجى تحديد المنطقة المستهدفة للمراوس.');
    }
    setStep((prev) => Math.min(prev + 1, totalSteps));
  };

  const prevStep = () => setStep((prev) => Math.max(prev - 1, 1));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phoneNumber.trim()) return alert('رقم الواتساب مطلوب للتواصل عند إيجاد المطابقة.');

    setIsSubmitting(true);

    const { error } = await supabase.from('swap_requests').insert([
      {
        current_type: currentType,
        current_location: currentLocation.trim(),
        current_value_usd: Number(currentValue) || 0,
        desired_type: desiredType,
        desired_location: desiredLocation.trim(),
        difference_willingness: differenceWillingness,
        notes: notes.trim() || null,
        phone_number: phoneNumber.trim(),
        status: 'open',
      },
    ]);

    if (!error) {
      await notifyLead({
        category: '🔄 طلب مراوس ذكي (البصرة)',
        summary: `الحالي: ${currentType} (${currentLocation}) بقيمة ~$${Number(currentValue).toLocaleString()} ← المطلوب: ${desiredType} (${desiredLocation})`,
        extra: `الفارق: ${differenceWillingness} ${notes ? '| ' + notes : ''}`,
        phone: phoneNumber.trim(),
      });
    }

    setIsSubmitting(false);

    if (error) {
      alert('حدث خطأ تقني، يرجى المحاولة مرة أخرى.');
    } else {
      setIsSuccess(true);
    }
  };

  const waVipSwapUrl = `https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent(
    `مرحباً عقار مخرج، سجلت طلب مراوس (${currentType} في ${currentLocation} مقابل ${desiredType} في ${desiredLocation}) وأرغب بتمييز الطلب لأولوية المطابقة السريعة عبر زين كاش.`
  )}`;

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 font-sans pb-16" dir="rtl">
      <Navbar />

      <div className="max-w-3xl mx-auto px-4 pt-10">
        <div className="text-center mb-8">
          <span className="bg-emerald-100 text-emerald-800 px-4 py-1.5 rounded-full text-xs font-extrabold inline-block mb-3">
            أول محرك مطابقة للمراوس العقاري في البصرة
          </span>
          <h1 className="text-3xl sm:text-5xl font-black text-slate-900 mb-3">
            المراوس <span className="text-emerald-600">الذكي</span>
          </h1>
          <p className="text-slate-600 font-medium text-sm sm:text-base max-w-xl mx-auto">
            لا تجمّد أموالك بانتظار المشتري الكاش. أدخل مواصفات بيتك أو شقتك أو سيارتك وما تبحث عنه، وخوارزميتنا تطابقك بسرية تامة بدون إزعاج الدلالين.
          </p>
        </div>

        <div className="bg-white p-6 sm:p-10 rounded-3xl shadow-xl border border-slate-200 mb-12">
          {!isSuccess && (
            <div className="mb-8">
              <div className="flex justify-between text-xs font-extrabold text-slate-400 mb-2">
                <span className={step >= 1 ? 'text-emerald-600' : ''}>1. ما أملكه حالياً</span>
                <span className={step >= 2 ? 'text-emerald-600' : ''}>2. المطلوب للمراوس</span>
                <span className={step >= 3 ? 'text-emerald-600' : ''}>3. التفعيل السري</span>
              </div>
              <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-600 transition-all duration-300"
                  style={{ width: `${(step / totalSteps) * 100}%` }}
                />
              </div>
            </div>
          )}

          {isSuccess ? (
            <div className="text-center py-6 space-y-5">
              <div className="text-6xl">🚀</div>
              <h2 className="text-2xl sm:text-3xl font-black text-emerald-700">تم إطلاق طلب المراوس بنجاح!</h2>
              <p className="text-slate-600 text-sm font-medium max-w-md mx-auto leading-relaxed">
                طلبك الآن داخل محرك المطابقة السري. سنتواصل معك على الواتساب فور ظهور شريك مطابق لشروطك.
              </p>

              <div className="bg-amber-50 border border-amber-200 p-5 rounded-2xl max-w-md mx-auto">
                <p className="text-xs font-extrabold text-amber-900 mb-2">⚡ هل تريد أولوية المطابقة والنشر المميز؟</p>
                <p className="text-xs text-slate-700 mb-4">
                  فعّل «المراوس السريع VIP» لمدة 30 يوماً بـ 15,000 د.ع عبر زين كاش لوضع طلبك في قمة نتائج البحث.
                </p>
                <a
                  href={waVipSwapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block w-full bg-amber-500 hover:bg-amber-600 text-slate-950 font-black py-3 rounded-xl text-sm transition-colors"
                >
                  ★ ترقية الطلب إلى VIP عبر الواتساب
                </a>
              </div>

              <div>
                <Link href="/explore" className="text-emerald-700 font-bold text-sm hover:underline">
                  تصفح خريطة البصرة الآن ←
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              {step === 1 && (
                <div className="space-y-5">
                  <h2 className="text-xl font-black text-slate-900">🏠 مواصفات ما تملكه حالياً</h2>
                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 mb-1.5">النوع</label>
                    <select
                      value={currentType}
                      onChange={(e) => setCurrentType(e.target.value)}
                      className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-sm"
                    >
                      <option>شقة في مجمع سكني</option>
                      <option>بيت / دار سكنية</option>
                      <option>قطعة أرض طابو صرف</option>
                      <option>سيارة حديثة + فرق نقدي</option>
                      <option>محل / عقار تجاري</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 mb-1.5">المنطقة في البصرة (أو نوع السيارة)</label>
                    <input
                      type="text"
                      list="basra-districts-list"
                      value={currentLocation}
                      onChange={(e) => setCurrentLocation(e.target.value)}
                      placeholder="مثال: مجمع الأمل، الزبير، الجزائر..."
                      className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 mb-1.5">القيمة التقديرية بالدولار ($)</label>
                    <input
                      type="number"
                      min="1000"
                      value={currentValue}
                      onChange={(e) => setCurrentValue(e.target.value)}
                      placeholder="مثال: 110000"
                      className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-sm"
                    />
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-5">
                  <h2 className="text-xl font-black text-emerald-700">🎯 المواصفات التي تبحث عنها</h2>
                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 mb-1.5">المطلوب للمراوس</label>
                    <select
                      value={desiredType}
                      onChange={(e) => setDesiredType(e.target.value)}
                      className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-sm"
                    >
                      <option>شقة أصغر + استلام فرق كاش</option>
                      <option>شقة أكبر أو بيت (سأدفع الفرق)</option>
                      <option>شقة في مجمع سكني حديث بالبصرة</option>
                      <option>سيارة حديثة + فرق نقدي</option>
                      <option>عقار في محافظة أخرى</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 mb-1.5">الموقع المستهدف</label>
                    <input
                      type="text"
                      list="basra-districts-list"
                      value={desiredLocation}
                      onChange={(e) => setDesiredLocation(e.target.value)}
                      placeholder="مثال: مجمع الجوهرة، شط العرب، البراضعية..."
                      className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 mb-1.5">وضع الفارق النقدي</label>
                    <select
                      value={differenceWillingness}
                      onChange={(e) => setDifferenceWillingness(e.target.value)}
                      className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-sm"
                    >
                      <option>أريد استلام فرق نقدي</option>
                      <option>مستعد لدفع فرق نقدي</option>
                      <option>مراوس رأس برأس (بدون فرق)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 mb-1.5">تفاصيل إضافية (اختياري)</label>
                    <textarea
                      rows={2}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="المساحة، نوع السند، شروط خاصة..."
                      className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-medium text-sm"
                    />
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-5">
                  <h2 className="text-xl font-black text-slate-900">📱 تفعيل المطابقة السرية</h2>
                  <div className="bg-emerald-50 border-r-4 border-emerald-600 p-4 rounded-xl text-xs sm:text-sm text-emerald-900 font-bold leading-relaxed">
                    🛡️ رقمك لا يظهر لأي شخص ولا لأي دلال. يتواصل معك نظامنا فقط عند إيجاد طرف مطابق لشروطك وجاهز للاتفاق.
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 mb-1.5">رقم الواتساب الخاص بك</label>
                    <input
                      type="tel"
                      required
                      dir="ltr"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="+964 77..."
                      className="w-full p-4 rounded-xl bg-slate-50 border-2 border-slate-200 focus:border-emerald-600 font-bold text-center text-lg outline-none"
                    />
                  </div>
                </div>
              )}

              <datalist id="basra-districts-list">
                {BASRA_DISTRICTS.map((d) => (
                  <option key={d.name} value={d.name} />
                ))}
              </datalist>

              <div className="flex justify-between items-center mt-8 pt-5 border-t border-slate-100">
                {step > 1 ? (
                  <button
                    type="button"
                    onClick={prevStep}
                    className="text-slate-600 hover:text-slate-900 font-bold px-5 py-3 rounded-xl text-sm"
                  >
                    رجوع
                  </button>
                ) : (
                  <div />
                )}

                {step < totalSteps ? (
                  <button
                    type="button"
                    onClick={nextStep}
                    className="bg-slate-900 hover:bg-emerald-600 text-white px-8 py-3 rounded-xl font-extrabold text-sm transition-colors shadow"
                  >
                    التالي ←
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-400 text-white px-8 py-3.5 rounded-xl font-extrabold text-sm shadow-lg transition-all"
                  >
                    {isSubmitting ? 'جاري التفعيل...' : 'أطلق خوارزمية المراوس 🚀'}
                  </button>
                )}
              </div>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}