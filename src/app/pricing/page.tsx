'use client';

import { useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import { ADMIN_WHATSAPP, notifyLead } from '@/lib/basraData';

const ON_DEMAND_SERVICES = [
  {
    id: 'snagging',
    title: 'الفحص الهندسي الميداني قبل الشراء أو الاستلام',
    price: 'حسب المساحة',
    desc: 'فحص شامل للكهرباء والصحيات والرطوبة والمجاري بتقرير فني واضح يحميك قبل دفع العربون أو الاستلام.',
    href: '/services/snagging',
    cta: 'اطلب الفحص الهندسي ←',
  },
  {
    id: 'verify',
    title: 'التحقق من الطابو والسند قبل العربون',
    price: 'فحص أولي مجاني',
    desc: 'مراجعة مبدئية لتفاصيل السند والموقف القانوني وتوجيهك للخطوات السليمة لحماية فلوسك في البصرة.',
    href: '/verify',
    cta: 'افحص السند الآن ←',
  },
  {
    id: 'expat-check',
    title: 'كشف موقعي مصوّر للمغتربين بالبصرة',
    price: '60$ / للطلب',
    desc: 'زيارة ميدانية وفيديو مفصّل للبيت والشارع والجوار والخدمات قبل أن تحوّل دولاراً واحداً من الخارج.',
    planLabel: 'كشف موقعي مصور للمغتربين (60$)',
    roleDefault: 'مشتري / مغترب',
    cta: 'اطلب الكشف المصوّر',
  },
];

export default function PricingPage() {
  const [selectedPlan, setSelectedPlan] = useState(
    'شراكة مقاولين وشركات تنفيذ (عمولة نجاح)'
  );
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('مقاول / شركة تنفيذ');
  const [notes, setNotes] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const selectAndScroll = (planLabel: string, defaultRole?: string) => {
    setSelectedPlan(planLabel);
    if (defaultRole) setRole(defaultRole);
    setSent(false);
    const el = document.getElementById('partner-box');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.trim()) return;
    setSending(true);
    await notifyLead({
      category: `طلب شراكة / خدمة - ${selectedPlan}`,
      summary: `المسار: ${selectedPlan} | الصفة: ${role}`,
      phone: phone.trim(),
      extra: `الاسم: ${name || '-'} | المنطقة والتفاصيل: ${notes || '-'}`,
    });
    setSending(false);
    setSent(true);
  };

  const waUrl = `https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent(
    `السلام عليكم إدارة عقار مَخْرَج بالبصرة\nأرغب بالتنسيق بخصوص: ${selectedPlan}\n- الاسم: ${name || '-'}\n- رقم الهاتف: ${phone}\n- الصفة: ${role}\n- المنطقة / التفاصيل: ${notes || '-'}`
  )}`;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900" dir="rtl">
      <Navbar />

      {/* الهيدر الرئيسي */}
      <section className="bg-slate-950 text-white py-14 sm:py-20">
        <div className="max-w-5xl mx-auto px-4 text-center">
          <span className="inline-block bg-amber-400/15 border border-amber-400/40 text-amber-300 text-xs font-black px-4 py-1.5 rounded-full mb-4">
            آلية العمل والشراكة في البصرة • شفافية كاملة بدون رسوم مخفية
          </span>
          <h1 className="text-3xl sm:text-5xl font-black leading-tight mb-4">
            مجاني لصاحب البيت..{' '}
            <span className="text-emerald-400">وشراكة نجاح</span> للمحترفين
          </h1>
          <p className="text-slate-300 text-sm sm:text-lg max-w-2xl mx-auto">
            نعمل بنموذج واضح وعادل للجميع في البصرة: أدوات مجانية للمواطن، وشراكة
            عمولة نجاح للمقاولين بدون مبالغ مقدمة، ومقاعد محدودة لمكاتب العقار
            المعتمدة.
          </p>
        </div>
      </section>

      {/* المسارات الثلاثة */}
      <section className="max-w-6xl mx-auto px-4 -mt-10 pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {/* 1. للمواطن وصاحب البيت */}
          <div className="bg-white rounded-3xl p-7 border border-slate-200 shadow-sm flex flex-col justify-between">
            <div>
              <span className="inline-block bg-slate-100 text-slate-700 text-xs font-black px-3 py-1 rounded-full mb-4">
                للأفراد وأصحاب البيوت
              </span>
              <h2 className="text-2xl font-black text-slate-900">
                المواطن وصاحب البيت
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                كل الأدوات الأساسية لخدمتك وحمايتك في البصرة
              </p>

              <div className="my-6 flex items-baseline gap-2">
                <span className="text-4xl font-black text-slate-900">0 د.ع</span>
                <span className="text-xs font-bold text-emerald-700">
                  بدون عمولة على صاحب البيت
                </span>
              </div>

              <ul className="space-y-3 text-sm text-slate-700 font-medium mb-8">
                <li className="flex items-start gap-2">
                  <span className="text-emerald-600 font-black mt-0.5">✓</span>
                  <span>تصفح خريطة البصرة بأسعار معلنة وواضحة</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-emerald-600 font-black mt-0.5">✓</span>
                  <span>
                    استخدام حاسبة تكلفة البناء والترميم ومؤشر الأسعار فوراً
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-emerald-600 font-black mt-0.5">✓</span>
                  <span>
                    ترتيب كشف ميداني وإصدار عرض سعر رسمي ومكتوب بإشراف الإدارة
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-emerald-600 font-black mt-0.5">✓</span>
                  <span>
                    إضافة عقارك أو تقديم طلب تخارج سريع بدون عمولة على البائع
                  </span>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <Link
                href="/services"
                className="block text-center bg-slate-900 hover:bg-emerald-600 text-white font-black py-3.5 rounded-2xl text-sm transition"
              >
                احسب تكلفة مشروعك الآن
              </Link>
              <Link
                href="/explore"
                className="block text-center bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold py-2.5 rounded-xl text-xs transition"
              >
                أو تصفح خريطة البصرة ←
              </Link>
            </div>
          </div>

          {/* 2. للمقاولين وشركات التنفيذ */}
          <div className="bg-white rounded-3xl p-7 border-2 border-emerald-600 shadow-2xl relative flex flex-col justify-between">
            <div className="absolute -top-3.5 left-6 bg-emerald-600 text-white text-xs font-black px-4 py-1 rounded-full shadow">
              نموذج الشراكة الفعلي للمقاولين
            </div>

            <div>
              <span className="inline-block bg-emerald-50 text-emerald-800 text-xs font-black px-3 py-1 rounded-full mb-4">
                للمقاولين وشركات البناء والترميم والطاقة
              </span>
              <h2 className="text-2xl font-black text-slate-900">
                شراكة التنفيذ بالعمولة
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                نربح معك فقط عندما تتعاقد فعلياً مع العميل
              </p>

              <div className="my-6">
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl font-black text-emerald-700">
                    0 د.ع
                  </span>
                  <span className="text-sm font-extrabold text-slate-700">
                    مقدم أو اشتراك شهري
                  </span>
                </div>
                <p className="text-xs font-bold text-slate-500 mt-1">
                  عمولة نجاح متفق عليها عند توقيع العقد واستلام العربون فقط
                </p>
              </div>

              <ul className="space-y-3 text-sm text-slate-800 font-semibold mb-8">
                <li className="flex items-start gap-2">
                  <span className="text-emerald-600 font-black mt-0.5">✓</span>
                  <span>
                    لا رسوم اشتراك شهرية ولا رسوم فتح أرقام — لا تدفع شيئاً مقدماً
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-emerald-600 font-black mt-0.5">✓</span>
                  <span>
                    المنصة تتحمل الإعلانات والتسويق والرد الأولي وفلترة الجادين
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-emerald-600 font-black mt-0.5">✓</span>
                  <span>
                    تستلم طلبات واضحة بالمنطقة والمساحة وموعد المباشرة الفعلي
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-emerald-600 font-black mt-0.5">✓</span>
                  <span>
                    اتفاقية شراكة تجريبية شفافة ومكتوبة تحفظ حقوق الطرفين
                  </span>
                </li>
              </ul>
            </div>

            <button
              type="button"
              onClick={() =>
                selectAndScroll(
                  'شراكة مقاولين وشركات تنفيذ (عمولة نجاح)',
                  'مقاول / شركة تنفيذ'
                )
              }
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black py-4 rounded-2xl text-sm shadow-lg shadow-emerald-600/20 transition"
            >
              قدّم كشريك تنفيذ معتمد بالبصرة
            </button>
          </div>

          {/* 3. لمكاتب العقار والمطورين B2B */}
          <div className="bg-slate-900 text-white rounded-3xl p-7 border border-amber-400/40 shadow-xl flex flex-col justify-between">
            <div>
              <span className="inline-block bg-amber-400/20 text-amber-300 text-xs font-black px-3 py-1 rounded-full mb-4">
                لمكاتب العقار والمطورين في البصرة
              </span>
              <h2 className="text-2xl font-black text-white">
                حصرية المناطق (B2B)
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                مقاعد محدودة جداً لكل منطقة على خريطة البصرة
              </p>

              <div className="my-6">
                <div className="text-3xl font-black text-amber-400">
                  حسب المنطقة
                </div>
                <p className="text-xs font-bold text-slate-400 mt-1">
                  اتفاق شهري أو مقاسمة دلالية (حد أقصى مكتبين لكل منطقة)
                </p>
              </div>

              <ul className="space-y-3 text-sm text-slate-200 font-medium mb-8">
                <li className="flex items-start gap-2">
                  <span className="text-amber-400 font-black mt-0.5">✓</span>
                  <span>
                    اعتماد مكتبك كـ <strong>المكتب الرسمي لمنطقتك</strong> على
                    خريطة البصرة
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-amber-400 font-black mt-0.5">✓</span>
                  <span>
                    توجيه استفسارات المشترين الكاش وطلبات البدائل في منطقتك مباشرة
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-amber-400 font-black mt-0.5">✓</span>
                  <span>
                    أولوية تسويق صفقات التنازل والتخارج ووحدات المجمعات السكنية
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-amber-400 font-black mt-0.5">✓</span>
                  <span>
                    تقارير واضحة بحجم الطلبات والزيارات الحقيقية في منطقتك
                  </span>
                </li>
              </ul>
            </div>

            <button
              type="button"
              onClick={() =>
                selectAndScroll(
                  'حجز منطقة لمكتب عقار / مطور (B2B)',
                  'مكتب عقاري / مطور'
                )
              }
              className="w-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-black py-4 rounded-2xl text-sm transition"
            >
              استفسر عن حجز منطقتك الآن
            </button>
          </div>
        </div>
      </section>

      {/* الخدمات المستقلة عند الطلب */}
      <section className="bg-white border-y border-slate-200 py-14">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-10">
            <span className="inline-block bg-slate-100 text-slate-700 text-xs font-black px-3.5 py-1 rounded-full mb-3">
              خدمات حماية مستقلة عند الطلب
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
              احمِ قرارك العقاري قبل دفع العربون
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {ON_DEMAND_SERVICES.map((srv) => (
              <div
                key={srv.id}
                className="bg-slate-50 rounded-3xl p-6 border border-slate-200 flex flex-col justify-between"
              >
                <div>
                  <div className="text-xs font-black text-emerald-700 mb-2">
                    {srv.price}
                  </div>
                  <h3 className="text-base font-black text-slate-900 mb-2">
                    {srv.title}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed mb-5">
                    {srv.desc}
                  </p>
                </div>

                {srv.href ? (
                  <Link
                    href={srv.href}
                    className="block w-full text-center bg-slate-900 hover:bg-emerald-600 text-white font-extrabold py-2.5 rounded-xl text-xs transition"
                  >
                    {srv.cta}
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      selectAndScroll(
                        srv.planLabel || srv.title,
                        srv.roleDefault
                      )
                    }
                    className="w-full bg-slate-900 hover:bg-emerald-600 text-white font-extrabold py-2.5 rounded-xl text-xs transition"
                  >
                    {srv.cta}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* نموذج التواصل المباشر */}
      <section id="partner-box" className="max-w-3xl mx-auto px-4 py-14">
        <div className="bg-white rounded-3xl p-7 sm:p-10 border border-slate-200 shadow-xl">
          <div className="text-center mb-6">
            <span className="inline-block bg-emerald-50 text-emerald-800 text-xs font-black px-3.5 py-1 rounded-full">
              تواصل مباشر مع إدارة البصرة
            </span>
            <h2 className="text-2xl font-black text-slate-900 mt-3">
              طلب شراكة أو حجز منطقة
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              المسار المختار حالياً:{' '}
              <strong className="text-emerald-700">{selectedPlan}</strong>
            </p>
          </div>

          {sent ? (
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 text-center space-y-4">
              <div className="text-3xl">✅</div>
              <h3 className="text-lg font-black text-emerald-900">
                تم استلام طلبك بنجاح
              </h3>
              <p className="text-xs text-slate-600">
                وصل إشعار فوري لإدارة عقار مَخْرَج بالبصرة. للتنسيق المباشر مع
                أستاذ حسين اضغط الزر أدناه:
              </p>
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block bg-emerald-600 hover:bg-emerald-700 text-white font-black px-7 py-3.5 rounded-2xl text-sm transition"
              >
                💬 متابعة الطلب عبر واتساب الإدارة
              </a>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                    الاسم أو اسم الشركة / المكتب
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="مثال: مكتب النخيل / شركة البناء الحديث"
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm font-bold outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                    رقم الهاتف (واتساب)
                  </label>
                  <input
                    type="tel"
                    required
                    dir="ltr"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="077XXXXXXXX"
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm font-bold text-left outline-none focus:border-emerald-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                    الصفة
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm font-bold bg-white outline-none focus:border-emerald-600"
                  >
                    <option value="مقاول / شركة تنفيذ">مقاول / شركة تنفيذ</option>
                    <option value="مكتب عقاري / مطور">مكتب عقاري / مطور</option>
                    <option value="مشتري / مغترب">مشتري / مغترب</option>
                    <option value="أخرى">أخرى</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                    المسار المطلوب
                  </label>
                  <select
                    value={selectedPlan}
                    onChange={(e) => setSelectedPlan(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm font-bold bg-white outline-none focus:border-emerald-600"
                  >
                    <option value="شراكة مقاولين وشركات تنفيذ (عمولة نجاح)">
                      شراكة مقاولين وشركات تنفيذ (0 مقدم)
                    </option>
                    <option value="حجز منطقة لمكتب عقار / مطور (B2B)">
                      حجز منطقة لمكتب عقار / مطور (B2B)
                    </option>
                    <option value="كشف موقعي مصور للمغتربين (60$)">
                      كشف موقعي مصور للمغتربين (60$)
                    </option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                  المناطق التي تغطيها بالبصرة أو تفاصيل إضافية
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="مثال: نغطي الطويسة والقبلة وأبي الخصيب — تخصص بناء وترميم وتشطيب كامل..."
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm font-bold outline-none focus:border-emerald-600"
                />
              </div>

              <button
                type="submit"
                disabled={sending}
                className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-black py-4 rounded-2xl text-base shadow-lg transition"
              >
                {sending ? 'جاري إرسال الطلب...' : 'إرسال طلب الشراكة للإدارة'}
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}