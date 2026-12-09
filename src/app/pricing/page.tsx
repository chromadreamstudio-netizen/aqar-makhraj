'use client';

import { useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import { ADMIN_WHATSAPP, notifyLead } from '@/lib/basraData';

const ON_DEMAND_SERVICES = [
  {
    id: 'vip-pin',
    title: 'دبوس ذهبي VIP على الخريطة',
    price: '20,000 د.ع / شهرياً',
    desc: 'تثبيت شقتك أو عقارك بأعلى خريطة البصرة والصفحة الرئيسية بـ 5 أضعاف المشاهدات.',
  },
  {
    id: 'safety-report',
    title: 'تقرير الأمان المعتمد قبل العربون',
    price: '75$ - 100$ / للطلب',
    desc: 'كشف موقعي مصور من فريقنا بالبصرة + مراجعة السند قانونياً مع محامٍ شريك قبل دفع أي عربون.',
  },
  {
    id: 'expat-check',
    title: 'كشف موقعي مصور للمغتربين',
    price: '60$ / للطلب',
    desc: 'فيديو ميداني 5 دقائق للبيت والشارع والجوار والخدمات قبل أن تحوّل دولاراً من الخارج.',
  },
  {
    id: 'featured-swap',
    title: 'تمييز طلب المراوس السري',
    price: '15,000 د.ع / للطلب',
    desc: 'أولوية المطابقة السرية لشقتك أو بيتك أو سيارتك مع الجادين في البصرة بدون نشر رقمك.',
  },
];

export default function PricingPage() {
  const [billing, setBilling] = useState<'monthly' | 'annual'>('annual');
  const [selectedPlan, setSelectedPlan] = useState('باقة الأعمال PRO (مكاتب وشركات)');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('مكتب عقاري');
  const [notes, setNotes] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const selectAndScroll = (planLabel: string) => {
    setSelectedPlan(planLabel);
    setSent(false);
    const el = document.getElementById('activate-box');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.trim()) return;
    setSending(true);
    await notifyLead({
      category: `طلب تفعيل باقة SaaS - ${selectedPlan}`,
      summary: `الباقة: ${selectedPlan} (${billing === 'annual' ? 'سنوي' : 'شهري'}) | الصفة: ${role}`,
      phone: phone.trim(),
      extra: `الاسم: ${name || '-'} | ملاحظات: ${notes || '-'}`,
    });
    setSending(false);
    setSent(true);
  };

  const waActivateUrl = `https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent(
    `السلام عليكم فريق عقار مخرج\nأرغب بتفعيل: ${selectedPlan} (${billing === 'annual' ? 'اشتراك سنوي' : 'اشتراك شهري'})\n- الاسم: ${name}\n- رقم الهاتف: ${phone}\n- الصفة: ${role}\n- طريقة الدفع المفضلة: سوبر كي`
  )}`;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar />

      {/* HEADER */}
      <section className="bg-slate-950 text-white py-14 sm:py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 text-center">
          <span className="inline-block bg-amber-400/15 border border-amber-400/40 text-amber-300 text-xs font-black px-4 py-1.5 rounded-full mb-4">
            باقات عقار مخرج • شفافية كاملة ودفع سهل عبر سوبر كي
          </span>
          <h1 className="text-3xl sm:text-5xl font-black leading-tight mb-4">
            مجاني للمواطن.. <span className="text-emerald-400">ومضاعف أرباح</span> للمحترفين
          </h1>
          <p className="text-slate-300 text-sm sm:text-lg max-w-2xl mx-auto mb-8">
            اختر الباقة المناسبة لهدفك: سواء كنت مواطناً تبحث بأمان، مكتباً عقارياً، شركة ترميم وتسليم مفتاح وطاقة، أو مستثمر كاش.
          </p>

          {/* MONTHLY / ANNUAL TOGGLE */}
          <div className="inline-flex items-center bg-slate-900 border border-slate-700 p-1.5 rounded-2xl">
            <button
              type="button"
              onClick={() => setBilling('monthly')}
              className={`px-5 py-2.5 rounded-xl text-sm font-black transition ${
                billing === 'monthly' ? 'bg-white text-slate-950 shadow' : 'text-slate-300 hover:text-white'
              }`}
            >
              دفع شهري
            </button>
            <button
              type="button"
              onClick={() => setBilling('annual')}
              className={`px-5 py-2.5 rounded-xl text-sm font-black transition flex items-center gap-2 ${
                billing === 'annual' ? 'bg-emerald-500 text-slate-950 shadow' : 'text-slate-300 hover:text-white'
              }`}
            >
              <span>دفع سنوي</span>
              <span className="bg-slate-950 text-amber-400 text-[11px] px-2 py-0.5 rounded-full">
                وفر 25%
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* 3 MAIN SAAS TIERS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 -mt-8 pb-14">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-7">
          {/* TIER 1: FREE */}
          <div className="bg-white rounded-3xl p-7 border border-slate-200 shadow-sm flex flex-col justify-between">
            <div>
              <div className="text-xs font-black text-emerald-700 bg-emerald-50 inline-block px-3 py-1 rounded-full mb-4">
                للأفراد والعوائل
              </div>
              <h2 className="text-2xl font-black text-slate-900">الباقة المجانية</h2>
              <p className="text-xs text-slate-500 mt-1">كل الأدوات الأساسية لحمايتك ومساعدتك بالبصرة</p>
              <div className="my-6">
                <span className="text-4xl font-black text-slate-900">0 د.ع</span>
                <span className="text-xs font-bold text-slate-500 mr-2">مجاناً للأبد</span>
              </div>
              <ul className="space-y-3 text-sm text-slate-700 font-medium mb-8">
                <li className="flex items-start gap-2.5">
                  <span className="text-emerald-600 font-black mt-0.5">✓</span>
                  <span>تصفح خريطة إيجارات وعقارات البصرة بأسعار معلنة</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-emerald-600 font-black mt-0.5">✓</span>
                  <span>استخدام مؤشر أسعار البصرة 2026 بـ 30 ثانية</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-emerald-600 font-black mt-0.5">✓</span>
                  <span>فحص أولي مجاني للسند والسعر في شبكة الثقة</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-emerald-600 font-black mt-0.5">✓</span>
                  <span>استلام 3 عروض من شركات الترميم وتسليم مفتاح والطاقة (0% عمولة)</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-emerald-600 font-black mt-0.5">✓</span>
                  <span>نشر إعلان شقة أو عقار عادي مجاناً</span>
                </li>
              </ul>
            </div>
            <Link
              href="/explore"
              className="block text-center bg-slate-100 hover:bg-slate-200 text-slate-900 font-black py-3.5 rounded-2xl text-sm transition"
            >
              ابدأ الاستخدام مجاناً
            </Link>
          </div>

          {/* TIER 2: PRO BUSINESS (MOST POPULAR) */}
          <div className="bg-white rounded-3xl p-7 border-2 border-emerald-600 shadow-2xl relative flex flex-col justify-between">
            <div className="absolute -top-3.5 left-6 bg-emerald-600 text-white text-xs font-black px-4 py-1 rounded-full shadow">
              الأكثر طلباً للمكاتب والشركات
            </div>
            <div>
              <div className="text-xs font-black text-emerald-700 bg-emerald-50 inline-block px-3 py-1 rounded-full mb-4">
                لمكاتب العقار وشركات الترميم وتسليم مفتاح والطاقة
              </div>
              <h2 className="text-2xl font-black text-slate-900">باقة الأعمال PRO</h2>
              <p className="text-xs text-slate-500 mt-1">حوّل منصتنا إلى مصدر زبائنك اليومي بالبصرة</p>
              <div className="my-6">
                <span className="text-4xl font-black text-emerald-700">
                  {billing === 'annual' ? '$30' : '$40'}
                </span>
                <span className="text-xs font-bold text-slate-500 mr-2">
                  / شهرياً {billing === 'annual' ? '(تدفع 360$ سنوياً • وفر 120$)' : '(أو 60 ألف د.ع سوبر كي)'}
                </span>
              </div>
              <ul className="space-y-3 text-sm text-slate-800 font-semibold mb-8">
                <li className="flex items-start gap-2.5">
                  <span className="text-emerald-600 font-black mt-0.5">✓</span>
                  <span>شارة شريك موثق بالبصرة على الخريطة والملف</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-emerald-600 font-black mt-0.5">✓</span>
                  <span>3 دبابيس ذهبية VIP شهرياً بأعلى خريطة البصرة</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-emerald-600 font-black mt-0.5">✓</span>
                  <span>
                    الدخول إلى <strong>شبكة المطابقة السرية للمكاتب (Blind MLS)</strong> بتقاسم عمولة 50/50
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-emerald-600 font-black mt-0.5">✓</span>
                  <span>أولوية استلام زبائن الترميم وتسليم مفتاح والطاقة والعزل المؤهلين</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-emerald-600 font-black mt-0.5">✓</span>
                  <span>ربط مباشر بواتساب المكتب وتقارير أداء شهرية</span>
                </li>
              </ul>
            </div>
            <button
              type="button"
              onClick={() => selectAndScroll('باقة الأعمال PRO (مكاتب وشركات)')}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black py-4 rounded-2xl text-sm shadow-lg shadow-emerald-600/20 transition"
            >
              فعّل باقة PRO عبر سوبر كي
            </button>
          </div>

          {/* TIER 3: VIP ELITE */}
          <div className="bg-slate-950 text-white rounded-3xl p-7 border border-amber-400/50 shadow-2xl flex flex-col justify-between">
            <div>
              <div className="text-xs font-black text-slate-950 bg-amber-400 inline-block px-3 py-1 rounded-full mb-4">
                لمستثمري الكاش والمطورين والشركات الأجنبية
              </div>
              <h2 className="text-2xl font-black text-white">عضوية النخبة VIP Elite</h2>
              <p className="text-xs text-slate-400 mt-1">وصول حصري للصفقات الكبرى قبل نزولها للسوق</p>
              <div className="my-6">
                <span className="text-4xl font-black text-amber-400">
                  {billing === 'annual' ? '$60' : '$80'}
                </span>
                <span className="text-xs font-bold text-slate-400 mr-2">
                  / شهرياً {billing === 'annual' ? '(تدفع 720$ سنوياً • وفر 240$)' : '(أو 120 ألف د.ع سوبر كي)'}
                </span>
              </div>
              <ul className="space-y-3 text-sm text-slate-200 font-medium mb-8">
                <li className="flex items-start gap-2.5">
                  <span className="text-amber-400 font-black mt-0.5">✓</span>
                  <span>
                    دخول <strong>غرفة اللقطات ومزاد الـ 72 ساعة المغلق</strong> (عقارات أقل من السوق بـ 15% - 20%)
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-amber-400 font-black mt-0.5">✓</span>
                  <span>
                    أولوية <strong>أفواج الشراء الجماعي</strong> لانتزاع خصم 12% - 15% من المطورين
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-amber-400 font-black mt-0.5">✓</span>
                  <span>
                    هيكلة صفقات <strong>الأقساط الآمنة بين الأفراد بدون بنك</strong> بعقود محمية
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-amber-400 font-black mt-0.5">✓</span>
                  <span>
                    بوابة <strong>سكن الشركات الأجنبية واللوجستيات B2B</strong> (البصرة والفاو)
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-amber-400 font-black mt-0.5">✓</span>
                  <span>تقرير مجاني واحد سنوياً من شبكة الثقة قبل العربون</span>
                </li>
              </ul>
            </div>
            <button
              type="button"
              onClick={() => selectAndScroll('عضوية النخبة VIP Elite (مستثمرين ومطورين)')}
              className="w-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-black py-4 rounded-2xl text-sm transition"
            >
              انضم إلى نادي النخبة VIP Elite
            </button>
          </div>
        </div>
      </section>

      {/* ON-DEMAND PAY-PER-SERVICE GRID */}
      <section className="bg-white border-y border-slate-200 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs font-black text-amber-700 bg-amber-100 px-3 py-1 rounded-full">
              بدون اشتراك شهري إجباري
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-3">
              خدمات الحماية والتمييز بالطلب (ادفع فقط عند الحاجة)
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {ON_DEMAND_SERVICES.map((srv) => (
              <div
                key={srv.id}
                className="bg-slate-50 rounded-3xl p-6 border border-slate-200 flex flex-col justify-between"
              >
                <div>
                  <div className="text-emerald-700 font-black text-lg mb-2">{srv.price}</div>
                  <h3 className="font-black text-slate-900 text-base mb-2">{srv.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed mb-5">{srv.desc}</p>
                </div>
                <button
                  type="button"
                  onClick={() => selectAndScroll(`${srv.title} (${srv.price})`)}
                  className="w-full bg-slate-900 hover:bg-emerald-600 text-white font-extrabold py-2.5 rounded-xl text-xs transition"
                >
                  اطلب الخدمة الآن
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ACTIVATION BOX */}
      <section id="activate-box" className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
        <div className="bg-white rounded-3xl p-7 sm:p-10 border border-slate-200 shadow-xl">
          <div className="text-center mb-6">
            <span className="bg-emerald-100 text-emerald-800 text-xs font-black px-3 py-1 rounded-full">
              تفعيل فوري خلال 15 دقيقة
            </span>
            <h2 className="text-2xl font-black text-slate-900 mt-3">طلب تفعيل الباقة أو الخدمة</h2>
            <p className="text-xs text-slate-500 mt-1">
              الخدمة المختارة: <strong className="text-emerald-700">{selectedPlan}</strong>
            </p>
          </div>

          {sent ? (
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 text-center space-y-4">
              <div className="text-emerald-800 font-black text-lg">
                ✓ تم استلام طلب التفعيل بنجاح!
              </div>
              <p className="text-xs text-slate-600">
                فريقنا بالبصرة استلم إشعاراً فورياً. لتسريع التفعيل عبر سوبر كي اضغط الزر أدناه:
              </p>
              <a
                href={waActivateUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block bg-emerald-600 hover:bg-emerald-700 text-white font-black px-7 py-3.5 rounded-2xl text-sm transition"
              >
                إتمام التفعيل عبر واتساب (سوبر كي)
              </a>
            </div>
          ) : (
            <form onSubmit={handleActivate} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-extrabold text-slate-700 mb-1.5">الاسم أو اسم المكتب / الشركة</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="مثال: مكتب الرافدين / شركة النور"
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-slate-700 mb-1.5">رقم الواتساب</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="077xxxxxxxx"
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1.5">صفتك في السوق</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm font-bold"
                >
                  <option value="مكتب عقاري">مكتب عقاري</option>
                  <option value="شركة ترميم وتسليم مفتاح / طاقة / تبريد">شركة ترميم وتسليم مفتاح / طاقة شمسية / تبريد / عزل</option>
                  <option value="مستثمر كاش">مستثمر كاش (غرفة اللقطات / الشراء الجماعي)</option>
                  <option value="مطور عقاري">مطور عقاري / إدارة مجمع سكني</option>
                  <option value="صاحب عقار / مغترب">صاحب عقار / مشتري / مغترب</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1.5">ملاحظات إضافية (اختياري)</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="اذكر تخصصك أو المنطقة التي تعمل بها في البصرة..."
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm font-bold"
                />
              </div>

              <button
                type="submit"
                disabled={sending}
                className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-black py-4 rounded-2xl text-base shadow-lg transition"
              >
                {sending ? 'جاري إرسال طلب التفعيل...' : 'إرسال طلب التفعيل الآن'}
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}