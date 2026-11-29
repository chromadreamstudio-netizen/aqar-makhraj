'use client';

import { useState } from 'react';
import Navbar from '../../components/Navbar';
import { supabase } from '../../lib/supabase';
import {
  ADMIN_WHATSAPP,
  BASRA_DISTRICTS,
  USD_TO_IQD_MARKET,
  notifyLead,
} from '../../lib/basraData';

const SERVICE_TYPES = [
  { id: 'finishing', label: 'إكساء وترميم شقة/بيت', icon: '🏗️', desc: 'تشطيب كامل أو تجديد لرفع سعر البيع والإيجار' },
  { id: 'solar', label: 'منظومة طاقة شمسية', icon: '☀️', desc: 'ألواح + إنفرتر + بطاريات ليثيوم لكهرباء 24 ساعة' },
  { id: 'ac', label: 'تكييف مركزي وسبالت', icon: '❄️', desc: 'تأسيس وتجهيز تبريد متكامل لصيف البصرة' },
  { id: 'kitchen', label: 'مطابخ حديثة وPVC', icon: '🪟', desc: 'تفصيل مطابخ عصرية وشبابيك عازلة للحرارة' },
  { id: 'waterproofing', label: 'عزل أسطح حراري ومائي', icon: '🛡️', desc: 'فوم / إيبوكسي / شتايكر ضد الرطوبة والحرارة' },
];

export default function ServicesPage() {
  const [step, setStep] = useState(1);
  const [serviceType, setServiceType] = useState('finishing');
  const [district, setDistrict] = useState(BASRA_DISTRICTS[6].name);
  const [space, setSpace] = useState('120');
  const [currentCondition, setCurrentCondition] = useState('old');
  const [desiredFinish, setDesiredFinish] = useState('deluxe');
  const [includeSolar, setIncludeSolar] = useState(false);
  const [notes, setNotes] = useState('');
  const [phone, setPhone] = useState('');

  const [estimatedMin, setEstimatedMin] = useState(0);
  const [estimatedMax, setEstimatedMax] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  // نموذج تسجيل شركات البصرة الموثّقة
  const [companyName, setCompanyName] = useState('');
  const [specialty, setSpecialty] = useState('إكساء وترميم');
  const [partnerPhone, setPartnerPhone] = useState('');
  const [mapsUrl, setMapsUrl] = useState('');
  const [partnerSubmitting, setPartnerSubmitting] = useState(false);
  const [partnerSuccess, setPartnerSuccess] = useState(false);

  const calculateEstimate = (e: React.FormEvent) => {
    e.preventDefault();
    const area = Number(space) || 0;
    if (area < 20) return alert('يرجى إدخال مساحة صحيحة (20 متر مربع فأكثر).');

    let minTotal = 0;
    let maxTotal = 0;

    if (serviceType === 'finishing') {
      let rate = 110;
      if (currentCondition === 'skeleton') {
        rate = desiredFinish === 'commercial' ? 90 : desiredFinish === 'deluxe' ? 145 : 220;
      } else if (currentCondition === 'old') {
        rate = desiredFinish === 'commercial' ? 110 : desiredFinish === 'deluxe' ? 170 : 250;
      } else {
        rate = desiredFinish === 'commercial' ? 50 : desiredFinish === 'deluxe' ? 85 : 130;
      }
      minTotal = area * rate * 0.9;
      maxTotal = area * rate * 1.1;
      if (includeSolar) {
        minTotal += 2800;
        maxTotal += 4200;
      }
    } else if (serviceType === 'solar') {
      const kwFactor = area <= 120 ? 1 : area <= 220 ? 1.45 : 2;
      minTotal = 2600 * kwFactor;
      maxTotal = 3800 * kwFactor;
    } else if (serviceType === 'ac') {
      const units = Math.max(2, Math.round(area / 35));
      minTotal = units * 480;
      maxTotal = units * 750;
    } else if (serviceType === 'kitchen') {
      minTotal = desiredFinish === 'commercial' ? 1600 : desiredFinish === 'deluxe' ? 2800 : 4500;
      maxTotal = minTotal * 1.35;
    } else {
      minTotal = area * 12;
      maxTotal = area * 20;
    }

    setEstimatedMin(Math.round(minTotal));
    setEstimatedMax(Math.round(maxTotal));
    setStep(2);
  };

  const handleSubmitLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.trim()) return alert('يرجى إدخال رقم الواتساب لاستلام عروض الشركات.');
    setIsSubmitting(true);

    const svcObj = SERVICE_TYPES.find((s) => s.id === serviceType);
    const { error } = await supabase.from('service_requests').insert([
      {
        service_type: serviceType,
        district,
        area_sqm: Number(space) || 0,
        current_condition: currentCondition,
        finish_level: desiredFinish,
        include_solar: serviceType === 'solar' ? true : includeSolar,
        estimated_min_usd: estimatedMin,
        estimated_max_usd: estimatedMax,
        notes: notes.trim() || null,
        phone_number: phone.trim(),
        status: 'new',
      },
    ]);

    if (!error) {
      await notifyLead({
        category: `🛠️ طلب ${svcObj?.label || serviceType} (فرصة كاش للمقاولين)`,
        summary: `المنطقة: ${district} | المساحة: ${space}م² | التقدير: $${estimatedMin.toLocaleString()} - $${estimatedMax.toLocaleString()}`,
        extra: `الحالة: ${currentCondition} | التشطيب: ${desiredFinish} | طاقة شمسية: ${includeSolar || serviceType === 'solar' ? 'نعم' : 'لا'} ${notes ? '| ملاحظات: ' + notes : ''}`,
        phone: phone.trim(),
      });
    }

    setIsSubmitting(false);
    if (error) {
      alert('حدث خطأ أثناء الحفظ، يرجى المحاولة مجدداً.');
    } else {
      setIsSuccess(true);
    }
  };

  const handlePartnerRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim() || !partnerPhone.trim()) return;
    setPartnerSubmitting(true);

    const { error } = await supabase.from('verified_partners').insert([
      {
        company_name: companyName.trim(),
        specialty,
        district: 'البصرة',
        phone_number: partnerPhone.trim(),
        google_maps_url: mapsUrl.trim() || null,
      },
    ]);

    if (!error) {
      await notifyLead({
        category: '🤝 تسجيل شركة/مقاول جديد بالبصرة',
        summary: `الشركة: ${companyName.trim()} | التخصص: ${specialty}`,
        extra: mapsUrl.trim() ? `الخريطة: ${mapsUrl.trim()}` : 'بدون رابط خريطة',
        phone: partnerPhone.trim(),
      });
    }

    setPartnerSubmitting(false);
    if (error) {
      alert('رقم الهاتف مسجّل مسبقاً أو حدث خطأ تقني.');
    } else {
      setPartnerSuccess(true);
      setCompanyName('');
      setPartnerPhone('');
      setMapsUrl('');
    }
  };

  const selectedServiceLabel = SERVICE_TYPES.find((s) => s.id === serviceType)?.label || 'إكساء';
  const waConfirmUrl = `https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent(
    `مرحباً عقار مخرج، طلبت 3 عروض أسعار لخدمة (${selectedServiceLabel}) في البصرة - ${district}، المساحة ${space}م²، والتكلفة التقديرية بين ${estimatedMin}$ و${estimatedMax}$. أرجو تأكيد الطلب وربطي بالشركات الموثّقة.`
  )}`;

  return (
    <main className="min-h-screen bg-slate-950 text-white font-sans" dir="rtl">
      <Navbar />

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* العمود الأيمن: التسويق والمزايا */}
          <div className="lg:col-span-5 space-y-6">
            <span className="inline-block bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 font-extrabold px-4 py-1.5 rounded-full text-xs">
              ماكينة توفير التكلفة لأهل البصرة — مجاناً لصاحب البيت
            </span>
            <h1 className="text-3xl sm:text-5xl font-black leading-tight">
              لا تقبل أول سعر من مقاول..{' '}
              <span className="text-emerald-400">دع 3 شركات موثّقة تتنافس لخدمتك!</span>
            </h1>
            <p className="text-slate-300 text-base leading-relaxed">
              سواء كنت تجدّد شقة لتأجيرها لموظفي الشركات النفطية بضعف السعر، أو تجهّز بيتك بالطاقة الشمسية والتكييف والمطبخ: احسب التكلفة العادلة بالبصرة الآن واستلم 3 عروض حقيقية بدون أي عمولة عليك.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
                <div className="text-2xl mb-2">🛡️</div>
                <h3 className="font-bold text-base mb-1">شركات بمقرات حقيقية</h3>
                <p className="text-xs text-slate-400 leading-relaxed">نتعامل فقط مع شركات وورش موثّقة العنوان والأعمال في البصرة.</p>
              </div>
              <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
                <div className="text-2xl mb-2">📉</div>
                <h3 className="font-bold text-base mb-1">وفّر 15% إلى 30%</h3>
                <p className="text-xs text-slate-400 leading-relaxed">المنافسة الشفافة بين 3 عروض تمنع المبالغة بأسعار المواد والعمل.</p>
              </div>
            </div>
          </div>

          {/* العمود الأيسر: الحاسبة التفاعلية */}
          <div className="lg:col-span-7">
            <div className="bg-white text-slate-900 p-6 sm:p-8 rounded-3xl shadow-2xl border border-slate-200">
              {isSuccess ? (
                <div className="text-center py-8 space-y-5">
                  <div className="text-6xl">✅</div>
                  <h2 className="text-2xl font-black text-slate-900">تم تسجيل طلبك في البصرة بنجاح!</h2>
                  <p className="text-slate-600 text-sm font-medium max-w-md mx-auto leading-relaxed">
                    لضمان إرسال طلبك لأفضل 3 شركات موثّقة فوراً، اضغط الزر أدناه لتأكيد التفاصيل السريع عبر وكيلنا على الواتساب (يمكنك إرسال صورة للمكان أو بصمة صوتية).
                  </p>
                  <a
                    href={waConfirmUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold px-8 py-4 rounded-xl shadow-lg transition-all"
                  >
                    💬 تأكيد الطلب عبر الواتساب الآن
                  </a>
                  <div>
                    <button
                      onClick={() => {
                        setIsSuccess(false);
                        setStep(1);
                      }}
                      className="text-slate-500 text-xs font-bold hover:underline"
                    >
                      حساب مشروع آخر
                    </button>
                  </div>
                </div>
              ) : step === 1 ? (
                <form onSubmit={calculateEstimate} className="space-y-5">
                  <div className="border-b border-slate-100 pb-4">
                    <h2 className="text-xl sm:text-2xl font-black text-slate-900">حاسبة تكلفة الإكساء والطاقة بالبصرة</h2>
                    <p className="text-xs text-slate-500 mt-1">اختر نوع العمل وأدخل بيانات عقارك للحصول على التقدير الفوري:</p>
                  </div>

                  {/* اختيار نوع الخدمة */}
                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 mb-2">نوع المشروع المطلوب</label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {SERVICE_TYPES.map((svc) => (
                        <button
                          key={svc.id}
                          type="button"
                          onClick={() => setServiceType(svc.id)}
                          className={`text-right p-3.5 rounded-2xl border-2 transition-all flex items-start gap-3 ${
                            serviceType === svc.id
                              ? 'border-emerald-600 bg-emerald-50'
                              : 'border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          <span className="text-2xl">{svc.icon}</span>
                          <div>
                            <div className="font-extrabold text-sm text-slate-900">{svc.label}</div>
                            <div className="text-[11px] text-slate-500 leading-snug mt-0.5">{svc.desc}</div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-extrabold text-slate-700 mb-1.5">المنطقة أو المجمع بالبصرة</label>
                      <select
                        value={district}
                        onChange={(e) => setDistrict(e.target.value)}
                        className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-sm outline-none focus:border-emerald-600"
                      >
                        {BASRA_DISTRICTS.map((d) => (
                          <option key={d.name} value={d.name}>
                            {d.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-extrabold text-slate-700 mb-1.5">مساحة العقار (م²)</label>
                      <input
                        type="number"
                        required
                        min="20"
                        value={space}
                        onChange={(e) => setSpace(e.target.value)}
                        className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-sm outline-none focus:border-emerald-600"
                        placeholder="مثال: 120"
                      />
                    </div>
                  </div>

                  {(serviceType === 'finishing' || serviceType === 'kitchen') && (
                    <>
                      {serviceType === 'finishing' && (
                        <div>
                          <label className="block text-xs font-extrabold text-slate-700 mb-1.5">الحالة الحالية للعقار</label>
                          <select
                            value={currentCondition}
                            onChange={(e) => setCurrentCondition(e.target.value)}
                            className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-sm outline-none focus:border-emerald-600"
                          >
                            <option value="skeleton">على الهيكل (بناء جديد)</option>
                            <option value="old">قديم (يحتاج ترميم وتجديد شامل)</option>
                            <option value="partial">تجديد جزئي (صبغ، أرضيات، حمامات)</option>
                          </select>
                        </div>
                      )}

                      <div>
                        <label className="block text-xs font-extrabold text-slate-700 mb-2">مستوى التشطيب والمواد</label>
                        <div className="grid grid-cols-3 gap-2">
                          {[
                            { id: 'commercial', icon: '🥉', title: 'اقتصادي' },
                            { id: 'deluxe', icon: '🥈', title: 'ديلوكس ممتاز' },
                            { id: 'super_deluxe', icon: '🥇', title: 'VIP فاخر' },
                          ].map((lvl) => (
                            <button
                              key={lvl.id}
                              type="button"
                              onClick={() => setDesiredFinish(lvl.id)}
                              className={`p-3 rounded-xl border-2 text-center transition-all ${
                                desiredFinish === lvl.id
                                  ? 'border-emerald-600 bg-emerald-50'
                                  : 'border-slate-200 hover:bg-slate-50'
                              }`}
                            >
                              <div className="text-xl mb-1">{lvl.icon}</div>
                              <div className="text-xs font-extrabold text-slate-800">{lvl.title}</div>
                            </button>
                          ))}
                        </div>
                      </div>
                    </>
                  )}

                  {serviceType === 'finishing' && (
                    <div
                      onClick={() => setIncludeSolar(!includeSolar)}
                      className="flex items-center gap-3 bg-amber-50 p-3.5 rounded-xl border border-amber-200 cursor-pointer"
                    >
                      <input type="checkbox" checked={includeSolar} readOnly className="w-5 h-5 accent-emerald-600" />
                      <span className="text-xs sm:text-sm font-bold text-slate-800">
                        أضف تسعيرة منظومة طاقة شمسية كاملة مع الإكساء ☀️
                      </span>
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full bg-slate-900 hover:bg-emerald-600 text-white font-extrabold text-base py-4 rounded-xl transition-all shadow-lg"
                  >
                    احسب التكلفة التقديرية الآن 📊
                  </button>
                </form>
              ) : (
                <form onSubmit={handleSubmitLead} className="space-y-5 text-center">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
                      {selectedServiceLabel} • {district}
                    </span>
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="text-xs font-bold text-slate-500 hover:text-slate-900"
                    >
                      تعديل البيانات ←
                    </button>
                  </div>

                  <h3 className="text-lg font-extrabold text-slate-800">التكلفة التقديرية العادلة في البصرة:</h3>

                  <div className="bg-slate-900 text-white py-6 px-4 rounded-2xl border-b-4 border-emerald-500 shadow-lg">
                    <div className="text-3xl sm:text-4xl font-black text-emerald-400" dir="ltr">
                      ${estimatedMin.toLocaleString()} - ${estimatedMax.toLocaleString()}
                    </div>
                    <p className="text-xs text-slate-300 mt-2 font-semibold">
                      تقريباً {Math.round((estimatedMin * USD_TO_IQD_MARKET) / 1_000_000)} إلى{' '}
                      {Math.round((estimatedMax * USD_TO_IQD_MARKET) / 1_000_000)} مليون دينار عراقي
                    </p>
                  </div>

                  <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-2xl text-right text-xs sm:text-sm text-emerald-900 font-semibold leading-relaxed">
                    💡 نربطك مجاناً مع <strong>3 شركات موثّقة بالبصرة</strong> لتقديم عروض أسعار حقيقية ومفصّلة دون أي التزام مالي عليك.
                  </div>

                  <div className="space-y-3 text-right">
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="رقم الواتساب (+964 77...)"
                      className="w-full p-4 rounded-xl bg-slate-50 border-2 border-slate-200 focus:border-emerald-600 font-bold text-center text-base outline-none"
                      dir="ltr"
                    />
                    <textarea
                      rows={2}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="ملاحظات إضافية أو موعد التنفيذ المطلوب (اختياري)..."
                      className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-medium text-sm outline-none focus:border-emerald-600"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-400 text-white font-extrabold text-base py-4 rounded-xl shadow-lg transition-all"
                  >
                    {isSubmitting ? 'جاري إرسال طلبك...' : 'اطلب 3 عروض أسعار مجانية الآن 👷‍♂️'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>

        {/* بوابة تسجيل شركات ومقاولي البصرة */}
        <div
          id="partner-register"
          className="mt-16 bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-10 scroll-mt-24"
        >
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
            <div>
              <span className="inline-block bg-amber-500/20 text-amber-300 text-xs font-extrabold px-3 py-1 rounded-full mb-3">
                للشركات والورش المعتمدة بالبصرة
              </span>
              <h2 className="text-2xl sm:text-3xl font-black mb-3">
                استقبل زبائن جاهزين للتنفيذ — وأول زبونين مجاناً!
              </h2>
              <p className="text-slate-400 text-sm leading-relaxed">
                سجّل شركتك في شبكة «عقار مَخْرَج». نؤهّل الزبائن بالذكاء الاصطناعي ونتأكد من جديتهم وميزانيتهم قبل عرضهم عليك، وتجرب أول طلبين مجاناً بالكامل قبل أي شحن رصيد عبر زين كاش.
              </p>
            </div>

            <div>
              {partnerSuccess ? (
                <div className="bg-emerald-950/80 border border-emerald-500/40 p-6 rounded-2xl text-center">
                  <p className="text-emerald-300 font-extrabold text-lg mb-1">✅ تم استلام تسجيل شركتك بنجاح!</p>
                  <p className="text-slate-300 text-xs">سيتواصل معك فريق التوثيق على الواتساب لتفعيل حسابك وإرسال أول طلب مؤهل.</p>
                </div>
              ) : (
                <form onSubmit={handlePartnerRegister} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="اسم الشركة أو المكتب الهندسي"
                    className="p-3.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm font-bold outline-none focus:border-emerald-500"
                  />
                  <select
                    value={specialty}
                    onChange={(e) => setSpecialty(e.target.value)}
                    className="p-3.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm font-bold outline-none focus:border-emerald-500"
                  >
                    <option value="إكساء وترميم">إكساء وترميم</option>
                    <option value="طاقة شمسية">طاقة شمسية</option>
                    <option value="تكييف وسبالت">تكييف وسبالت</option>
                    <option value="مطابخ وPVC">مطابخ وPVC</option>
                    <option value="عزل أسطح">عزل أسطح</option>
                  </select>
                  <input
                    required
                    type="tel"
                    dir="ltr"
                    value={partnerPhone}
                    onChange={(e) => setPartnerPhone(e.target.value)}
                    placeholder="واتساب الشركة (+964...)"
                    className="p-3.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm font-bold text-left outline-none focus:border-emerald-500"
                  />
                  <input
                    type="url"
                    value={mapsUrl}
                    onChange={(e) => setMapsUrl(e.target.value)}
                    placeholder="رابط المقر على خرائط جوجل (اختياري)"
                    className="p-3.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm font-bold outline-none focus:border-emerald-500"
                  />
                  <button
                    disabled={partnerSubmitting}
                    type="submit"
                    className="sm:col-span-2 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold py-3.5 rounded-xl text-sm transition-all"
                  >
                    {partnerSubmitting ? 'جاري التسجيل...' : 'سجّل شركتك واحصل على أول زبونين مجاناً ←'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}