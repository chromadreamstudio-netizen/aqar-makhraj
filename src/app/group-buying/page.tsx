'use client';

import { useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import { ADMIN_WHATSAPP, notifyLead } from '@/lib/basraData';

const ACTIVE_GROUPS = [
  {
    id: 'basra-apartments-1',
    title: 'فوج شقق المجمعات الاستثمارية - البصرة',
    area: 'المعقل • العشار • طريق شط العرب',
    targetUnits: 12,
    joinedUnits: 8,
    expectedDiscount: '12% - 15%',
    minBudget: '65,000$ - 110,000$',
    status: 'مفتوح للحجز (متبقي 4 مقاعد)',
  },
  {
    id: 'shatt-alarab-villas',
    title: 'فوج دور سكنية جاهزة - شط العرب والجزائر',
    area: 'شط العرب • التنومة • الجزائر',
    targetUnits: 10,
    joinedUnits: 6,
    expectedDiscount: '10% - 14%',
    minBudget: '120,000$ - 190,000$',
    status: 'قيد التشكيل (متبقي 4 مقاعد)',
  },
  {
    id: 'fao-land-investors',
    title: 'فوج مستثمري الكاش - أراضي وفرص الفاو',
    area: 'الفاو • طريق الميناء الكبير • خور الزبير',
    targetUnits: 8,
    joinedUnits: 5,
    expectedDiscount: '14% - 18%',
    minBudget: '40,000$ - 90,000$',
    status: 'مفتوح للمستثمرين (متبقي 3 مقاعد)',
  },
];

export default function GroupBuyingPage() {
  const [unitPrice, setUnitPrice] = useState(100000);
  const [discountRate, setDiscountRate] = useState(13);

  const [selectedGroup, setSelectedGroup] = useState(ACTIVE_GROUPS[0].title);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [budget, setBudget] = useState('75,000$ - 120,000$');
  const [paymentType, setPaymentType] = useState('كاش جاهز');
  const [notes, setNotes] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const savedAmount = Math.round((unitPrice * discountRate) / 100);
  const finalPrice = unitPrice - savedAmount;

  const chooseGroup = (groupTitle: string) => {
    setSelectedGroup(groupTitle);
    setSent(false);
    const el = document.getElementById('join-group-form');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.trim()) return;
    setSending(true);
    await notifyLead({
      category: `انضمام لفوج شراء جماعي - ${selectedGroup}`,
      summary: `الفوج: ${selectedGroup} | الميزانية: ${budget} | الدفع: ${paymentType}`,
      phone: phone.trim(),
      extra: `الاسم: ${name || '-'} | ملاحظات: ${notes || '-'}`,
    });
    setSending(false);
    setSent(true);
  };

  const waUrl = `https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent(
    `السلام عليكم فريق عقار مخرج\nأرغب بحجز مقعد مجاني في فوج الشراء الجماعي:\n- الفوج: ${selectedGroup}\n- الاسم: ${name}\n- رقم الهاتف: ${phone}\n- الميزانية التقريبية: ${budget}\n- طريقة الدفع: ${paymentType}`
  )}`;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900" dir="rtl">
      <Navbar />

      {/* HERO */}
      <section className="bg-slate-950 text-white py-12 sm:py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 text-center">
          <span className="inline-block bg-amber-400/15 border border-amber-400/40 text-amber-300 text-xs font-black px-4 py-1.5 rounded-full mb-4">
            ثغرة سوق البصرة • قوة التفاوض الجماعي بدون التزام مالي مسبق
          </span>
          <h1 className="text-3xl sm:text-5xl font-black leading-tight mb-4">
            لا تشترِ وحدك بسعر المفرق..{' '}
            <span className="text-emerald-400">اشترِ بسعر الجملة</span>
          </h1>
          <p className="text-slate-300 text-sm sm:text-lg max-w-2xl mx-auto mb-8 leading-relaxed">
            نجمع 8 إلى 12 مشترياً جاداً في فوج واحد وندخل على المطور العقاري في البصرة بقوة شراء
            تتجاوز المليون دولار لانتزاع خصم حقيقي بين <strong>12% و15%</strong> مع فحص قانوني
            وهندسي كامل.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <a
              href="#active-groups"
              className="w-full sm:w-auto bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black px-7 py-3.5 rounded-2xl text-sm transition shadow-lg"
            >
              تصفح الأفواج المفتوحة الآن
            </a>
            <a
              href="#savings-calc"
              className="w-full sm:w-auto bg-slate-800 hover:bg-slate-700 text-white font-extrabold px-7 py-3.5 rounded-2xl text-sm border border-slate-700 transition"
            >
              احسب كم ستوفر بـ 10 ثوانٍ
            </a>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 -mt-8 pb-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              step: '01',
              title: 'سجّل مقعدك مجاناً وبسرية',
              desc: 'اختر الفوج المناسب لميزانيتك بدون دفع أي عربون أو التزام حتى ترى العرض النهائي بعينك.',
            },
            {
              step: '02',
              title: 'نتفاوض باسم الفوج ككتلة واحدة',
              desc: 'بمجرد اكتمال العدد، ندخل على 3 مطورين بالبصرة لانتزاع أعلى خصم وأفضل شروط دفع.',
            },
            {
              step: '03',
              title: 'فحص هندسي وقانوني وتوقيع مباشر',
              desc: 'تشتري وتوقّع عقدك مباشرةً مع المطور بعد مراجعة السند وفحص البناء من فريق عقار مخرج.',
            },
          ].map((item) => (
            <div
              key={item.step}
              className="bg-white rounded-3xl p-6 border border-slate-200 shadow-md"
            >
              <div className="text-xs font-black text-emerald-700 bg-emerald-50 inline-block px-3 py-1 rounded-full mb-3">
                خطوة {item.step}
              </div>
              <h2 className="font-black text-slate-900 text-lg mb-2">{item.title}</h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* INTERACTIVE SAVINGS CALCULATOR */}
      <section id="savings-calc" className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-10 shadow-2xl border border-slate-800">
          <div className="text-center mb-8">
            <span className="text-xs font-black text-amber-300 bg-amber-400/15 px-3 py-1 rounded-full">
              حاسبة التوفير الفوري
            </span>
            <h2 className="text-2xl sm:text-3xl font-black mt-3">
              كم توفر عند الشراء ضمن فوج جماعي؟
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
            <div className="space-y-6">
              <div>
                <div className="flex items-center justify-between text-sm font-bold mb-2">
                  <span className="text-slate-300">سعر العقار المعلن لدى المطور</span>
                  <span className="text-emerald-400 font-black text-lg">
                    ${unitPrice.toLocaleString()}
                  </span>
                </div>
                <input
                  type="range"
                  min={40000}
                  max={300000}
                  step={5000}
                  value={unitPrice}
                  onChange={(e) => setUnitPrice(Number(e.target.value))}
                  className="w-full accent-emerald-400 cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                  <span>$40,000</span>
                  <span>$150,000</span>
                  <span>$300,000</span>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-sm font-bold mb-2">
                  <span className="text-slate-300">نسبة خصم الفوج المستهدفة</span>
                  <span className="text-amber-400 font-black text-lg">{discountRate}%</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={18}
                  step={1}
                  value={discountRate}
                  onChange={(e) => setDiscountRate(Number(e.target.value))}
                  className="w-full accent-amber-400 cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                  <span>10% (محافظ)</span>
                  <span>13% (متوسط)</span>
                  <span>18% (فوج كاش كبير)</span>
                </div>
              </div>
            </div>

            <div className="bg-slate-950 rounded-2xl p-6 border border-slate-800 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <span className="text-xs text-slate-400 font-bold">السعر الفردي المعتاد</span>
                <span className="text-base font-bold text-slate-400 line-through">
                  ${unitPrice.toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <span className="text-xs text-emerald-300 font-bold">السعر التقديري عبر الفوج</span>
                <span className="text-2xl font-black text-white">
                  ${finalPrice.toLocaleString()}
                </span>
              </div>
              <div className="bg-emerald-500/15 border border-emerald-500/30 rounded-xl p-4 text-center">
                <div className="text-xs font-bold text-emerald-300 mb-1">
                  مبلغ التوفير الصافي في جيبك
                </div>
                <div className="text-3xl font-black text-emerald-400">
                  ${savedAmount.toLocaleString()}
                </div>
                <div className="text-[11px] text-slate-300 mt-1">
                  يكفي لتأثيث الشقة بالكامل أو تركيب منظومة طاقة شمسية!
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ACTIVE GROUPS */}
      <section id="active-groups" className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="text-xs font-black text-emerald-700 bg-emerald-100 px-3 py-1 rounded-full">
            أفواج البصرة 2026
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-3">
            الأفواج المفتوحة للتسجيل حالياً
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-2">
            الحجز مجاني 100% — بمجرد اكتمال الفوج نتواصل مع الأعضاء لعرض أسعار المطورين واختيار الأفضل.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {ACTIVE_GROUPS.map((grp) => {
            const pct = Math.round((grp.joinedUnits / grp.targetUnits) * 100);
            return (
              <div
                key={grp.id}
                className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm hover:shadow-xl transition flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-[11px] font-black bg-amber-100 text-amber-800 px-2.5 py-1 rounded-full">
                      خصم مستهدف {grp.expectedDiscount}
                    </span>
                    <span className="text-[11px] font-bold text-emerald-700">
                      {grp.joinedUnits} / {grp.targetUnits} مقعد
                    </span>
                  </div>

                  <h3 className="font-black text-slate-900 text-lg mb-1">{grp.title}</h3>
                  <p className="text-xs font-bold text-slate-500 mb-4">{grp.area}</p>

                  {/* PROGRESS BAR */}
                  <div className="mb-4">
                    <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-600 rounded-full transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="text-[11px] font-extrabold text-emerald-700 mt-1.5">
                      {grp.status}
                    </div>
                  </div>

                  <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-100 text-xs space-y-1.5 mb-6">
                    <div className="flex justify-between">
                      <span className="text-slate-500 font-bold">الميزانية المقترحة:</span>
                      <span className="text-slate-900 font-black">{grp.minBudget}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500 font-bold">رسوم الحجز الأولي:</span>
                      <span className="text-emerald-700 font-black">0 د.ع (مجاني)</span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => chooseGroup(grp.title)}
                  className="w-full bg-slate-900 hover:bg-emerald-600 text-white font-black py-3.5 rounded-2xl text-sm transition"
                >
                  احجز مقعدك في هذا الفوج
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* REGISTRATION FORM */}
      <section id="join-group-form" className="max-w-3xl mx-auto px-4 sm:px-6 pb-16">
        <div className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200 shadow-xl">
          <div className="text-center mb-6">
            <span className="bg-emerald-100 text-emerald-800 text-xs font-black px-3 py-1 rounded-full">
              حجز مجاني بدون أي التزام مالي
            </span>
            <h2 className="text-2xl font-black text-slate-900 mt-3">
              سجّل مقعدك في الفوج القادم
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              الفوج المختار: <strong className="text-emerald-700">{selectedGroup}</strong>
            </p>
          </div>

          {sent ? (
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 text-center space-y-4">
              <div className="text-emerald-800 font-black text-lg">
                ✓ تم تسجيل مقعدك في قائمة الفوج بنجاح!
              </div>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                وصل إشعار فوري لفريقنا في البصرة. لتثبيت أولويتك ومعرفة تفاصيل المجمعات المرشحة
                مباشرةً عبر واتساب، اضغط الزر أدناه:
              </p>
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block bg-emerald-600 hover:bg-emerald-700 text-white font-black px-7 py-3.5 rounded-2xl text-sm transition"
              >
                تأكيد المقعد عبر واتساب عقار مخرج
              </a>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                  اختر الفوج المطلوب
                </label>
                <select
                  value={selectedGroup}
                  onChange={(e) => setSelectedGroup(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm font-bold bg-white"
                >
                  {ACTIVE_GROUPS.map((g) => (
                    <option key={g.id} value={g.title}>
                      {g.title}
                    </option>
                  ))}
                  <option value="طلب تشكيل فوج مخصص لمنطقة أو مجمع معين">
                    طلب تشكيل فوج مخصص لمجمع معين في البصرة
                  </option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                    الاسم الكامل
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="مثال: أحمد العبادي"
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                    رقم الواتساب
                  </label>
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                    الميزانية التقريبية
                  </label>
                  <select
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm font-bold bg-white"
                  >
                    <option value="40,000$ - 75,000$">40,000$ - 75,000$</option>
                    <option value="75,000$ - 120,000$">75,000$ - 120,000$</option>
                    <option value="120,000$ - 200,000$">120,000$ - 200,000$</option>
                    <option value="أكثر من 200,000$ (مستثمر)">أكثر من 200,000$ (مستثمر)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                    طريقة الدفع المتوفرة
                  </label>
                  <select
                    value={paymentType}
                    onChange={(e) => setPaymentType(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm font-bold bg-white"
                  >
                    <option value="كاش جاهز">كاش جاهز (أعلى أولوية خصم)</option>
                    <option value="دفعة أولى + أقساط">دفعة أولى + أقساط مع المطور</option>
                    <option value="شراء مع شركاء / عائلة">شراء مشترك (أكثر من وحدة)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                  مجمع أو منطقة مفضلة (اختياري)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="مثال: أفضل مجمع قريب من المعقل أو شط العرب بمساحة 150م..."
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm font-bold"
                />
              </div>

              <button
                type="submit"
                disabled={sending}
                className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-black py-4 rounded-2xl text-base shadow-lg transition"
              >
                {sending ? 'جاري تسجيل مقعدك...' : 'احجز مقعدي مجاناً في الفوج'}
              </button>

              <p className="text-center text-[11px] text-slate-500">
                تريد أولوية مضمونة في كل الأفواج وصفقات الـ 72 ساعة؟{' '}
                <Link href="/pricing" className="text-emerald-700 font-black underline">
                  تعرّف على عضوية النخبة VIP Elite
                </Link>
              </p>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}