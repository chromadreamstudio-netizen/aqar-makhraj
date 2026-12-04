'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import Navbar from '../../components/Navbar';
import { supabase } from '../../lib/supabase';
import {
  ADMIN_WHATSAPP,
  BASRA_DISTRICTS,
  USD_TO_IQD_MARKET,
  notifyLead,
} from '../../lib/basraData';

const SERVICE_TYPES = [
  {
    id: 'finishing',
    label: 'إنهاءات وترميم بيت / شقة',
    icon: '🏗️',
    desc: 'صبغ، سيراميك، سقوف ثانوية، صحيات وتجديد شامل',
  },
  {
    id: 'solar',
    label: 'منظومة طاقة شمسية',
    icon: '☀️',
    desc: 'ألواح + إنفرتر + بطاريات ليثيوم لكهرباء 24 ساعة',
  },
  {
    id: 'ac',
    label: 'سبالت وتبريد مركزي',
    icon: '❄️',
    desc: 'تأسيس وتجهيز سبالت وتبريد لصيف البصرة',
  },
  {
    id: 'kitchen',
    label: 'مطابخ حديثة وشبابيك PVC',
    icon: '🪟',
    desc: 'تفصيل مطابخ عصرية وشبابيك PVC عازلة للحر والغبار',
  },
  {
    id: 'waterproofing',
    label: 'عزل أسطح (إيزوكام وشتايكر)',
    icon: '🛡️',
    desc: 'إيزوكام / شتايكر / فوم ضد الحر والرطوبة والمطر',
  },
];

const ALL_BASRA_AREAS = Array.from(
  new Set([
    ...BASRA_DISTRICTS.map((d) => d.name),
    'التحسينية',
    'مناوي باشا',
    'مناوي لجم',
    'كوت الحجاج',
    'حي الخضراء',
    'المعقل',
    'القبلة',
    'حي الحسين',
    'كرمة علي',
    'الهارثة',
    'أم قصر',
    'الفاو',
    'القرنة',
    'منطقة أخرى بالبصرة',
  ])
);

export default function ServicesPage() {
  const calculatorRef = useRef<HTMLDivElement>(null);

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
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  // نموذج تسجيل الشركات والخلفات والمقاولين بالبصرة
  const [companyName, setCompanyName] = useState('');
  const [specialty, setSpecialty] = useState('إنهاءات وترميم (بناء، سيراميك، ديكور)');
  const [partnerPhone, setPartnerPhone] = useState('');
  const [partnerDistrict, setPartnerDistrict] = useState('');
  const [partnerError, setPartnerError] = useState('');
  const [partnerSubmitting, setPartnerSubmitting] = useState(false);
  const [partnerSuccess, setPartnerSuccess] = useState(false);

  const calculateEstimate = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const area = Number(space) || 0;
    if (area < 20) {
      setFormError('يرجى إدخال مساحة صحيحة (20 متر مربع فأكثر).');
      return;
    }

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

    setTimeout(() => {
      calculatorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const handleSubmitLead = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!phone.trim() || phone.replace(/\D/g, '').length < 9) {
      setFormError('يرجى إدخال رقم واتساب صحيح حتى ندزّلك عروض الأسعار.');
      return;
    }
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
        category: `🛠️ طلب ${svcObj?.label || serviceType} (فرصة كاش للشركات والخلفات)`,
        summary: `المنطقة: ${district} | المساحة: ${space}م² | التقدير: $${estimatedMin.toLocaleString()} - $${estimatedMax.toLocaleString()}`,
        extra: `الحالة: ${currentCondition} | المستوى: ${desiredFinish} | طاقة شمسية: ${includeSolar || serviceType === 'solar' ? 'نعم' : 'لا'} ${notes ? '| ملاحظات: ' + notes : ''}`,
        phone: phone.trim(),
      });
    }

    setIsSubmitting(false);
    if (error) {
      setFormError('حدث خطأ مؤقت أثناء الحفظ، جرب مرة ثانية أو راسلنا واتساب مباشرة.');
    } else {
      setIsSuccess(true);
    }
  };

  const handlePartnerRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setPartnerError('');
    if (!companyName.trim() || !partnerPhone.trim()) {
      setPartnerError('يرجى كتابة الاسم ورقم الواتساب.');
      return;
    }
    setPartnerSubmitting(true);

    const { error } = await supabase.from('verified_partners').insert([
      {
        company_name: companyName.trim(),
        specialty,
        district: partnerDistrict.trim() || 'البصرة',
        phone_number: partnerPhone.trim(),
        google_maps_url: null,
      },
    ]);

    if (!error) {
      await notifyLead({
        category: '🤝 تسجيل شركة / خلفة جديد بالبصرة',
        summary: `الاسم: ${companyName.trim()} | التخصص: ${specialty}`,
        extra: `المناطق بالبصرة: ${partnerDistrict.trim() || 'عموم البصرة'}`,
        phone: partnerPhone.trim(),
      });
    }

    setPartnerSubmitting(false);
    if (error) {
      setPartnerError('هذا الرقم مسجّل يمنا مسبقاً أو حدث خطأ بسيط، راسلنا على الواتساب مباشرة.');
    } else {
      setPartnerSuccess(true);
      setCompanyName('');
      setPartnerPhone('');
      setPartnerDistrict('');
    }
  };

  const selectedServiceLabel =
    SERVICE_TYPES.find((s) => s.id === serviceType)?.label || 'إنهاءات وترميم';

  const waConfirmUrl = `https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent(
    `السلام عليكم فريق عقار مَخْرَج بالبصرة، حسبت تكلفة (${selectedServiceLabel}) في (${district}) بمساحة ${space}م² (التقدير بين ${estimatedMin}$ و${estimatedMax}$)، وأريد أستلم 3 عروض أسعار مجاناً.`
  )}`;

  const waQuickVoiceUrl = `https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent(
    `السلام عليكم فريق عقار مَخْرَج، أريد 3 عروض أسعار لمشروع (${selectedServiceLabel}) في البصرة - ${district}، راح أدزلكم التفاصيل ببصمة صوتية:`
  )}`;

  return (
    <main className="min-h-screen bg-slate-950 text-white font-sans overflow-x-hidden" dir="rtl">
      <Navbar />

      <section className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-6 sm:py-12 lg:py-16">
        {/* بطاقة الخدمة الاستراتيجية: الفحص الهندسي قبل الشراء والاستلام */}
        <div className="mb-8 bg-gradient-to-l from-slate-900 via-slate-900 to-emerald-950/80 border border-amber-400/40 rounded-3xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xl">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-amber-400 text-slate-950 font-black text-[11px] px-2.5 py-1 rounded-full">
                📐 جديد — الفحص الهندسي المستقل (Property Snagging)
              </span>
              <span className="text-emerald-300 text-xs font-extrabold">
                البصرة • بغداد • أربيل • المحافظات
              </span>
            </div>
            <h2 className="text-lg sm:text-2xl font-black text-white">
              تشتري بيت أو تستلم شقة من مطوّر؟ افحصها بالكاميرا الحرارية والليزر قبل التوقيع!
            </h2>
            <p className="text-slate-300 text-xs sm:text-sm max-w-3xl">
              نكشف التسريبات والعزل والكهرباء والتأريض بتقرير هندسي مصوّر يمنحك قوة تفاوضية فورية، مع خيار دمج فحص السند (باقة درع المشتري) بخصم 30%.
            </p>
          </div>
          <Link
            href="/services/snagging"
            className="shrink-0 text-center bg-amber-400 hover:bg-amber-300 text-slate-950 font-black px-6 py-3.5 rounded-2xl text-sm shadow-lg transition"
          >
            احسب تكلفة الفحص الهندسي ←
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
          {/* العمود الأيمن: العنوان والمزايا */}
          <div className="lg:col-span-5 space-y-4 sm:space-y-6">
            <span className="inline-block bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 font-extrabold px-3.5 py-1.5 rounded-full text-xs">
              خدمة مجانية 100% لأهل البصرة — 0% عمولة عالبيت
            </span>
            <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black leading-tight">
              لا تقبل أول سعر من مقاول..{' '}
              <span className="text-emerald-400">خلّي 3 شركات وخلفات بالبصرة يتنافسون على سعرك!</span>
            </h1>
            <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
              سواء تريد ترمّم شقة وتجدّدها لتأجيرها بضعف السعر، أو تركّب منظومة طاقة شمسية وسبالت ومطبخ وإيزوكام لبيتك: احسب التكلفة العادلة بالبصرة الآن واستلم 3 عروض حقيقية بدون أي عمولة عليك.
            </p>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="bg-slate-900 border border-slate-800 p-3.5 sm:p-5 rounded-2xl">
                <div className="text-xl sm:text-2xl mb-1.5">🛡️</div>
                <h3 className="font-bold text-xs sm:text-base mb-1">شركات وخلفات معروفين</h3>
                <p className="text-[11px] sm:text-xs text-slate-400 leading-relaxed">
                  نتعامل ويه شركات ومقاولين وخلفات شغلهم مضبوط ومعروف بالبصرة.
                </p>
              </div>
              <div className="bg-slate-900 border border-slate-800 p-3.5 sm:p-5 rounded-2xl">
                <div className="text-xl sm:text-2xl mb-1.5">📉</div>
                <h3 className="font-bold text-xs sm:text-base mb-1">وفّر 15% إلى 30%</h3>
                <p className="text-[11px] sm:text-xs text-slate-400 leading-relaxed">
                  المنافسة بين 3 عروض واضحة تمنع المبالغة بأسعار المواد والعمل.
                </p>
              </div>
            </div>
          </div>

          {/* العمود الأيسر: الحاسبة التفاعلية */}
          <div ref={calculatorRef} className="lg:col-span-7 scroll-mt-20">
            <div className="bg-white text-slate-900 p-4 sm:p-8 rounded-3xl shadow-2xl border border-slate-200">
              {isSuccess ? (
                <div className="text-center py-6 sm:py-8 space-y-5">
                  <div className="text-5xl sm:text-6xl">✅</div>
                  <h2 className="text-xl sm:text-2xl font-black text-slate-900">
                    تم استلام طلبك بالبصرة بنجاح!
                  </h2>
                  <p className="text-slate-600 text-sm font-medium max-w-md mx-auto leading-relaxed">
                    حتى نحول طلبك فوراً لأفضل 3 شركات وخلفات بمنطقتك، اضغط الزر أدناه لتأكيد التفاصيل على الواتساب (وتكدر تدزّ صورة للمكان أو بصمة صوتية).
                  </p>
                  <a
                    href={waConfirmUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block sm:inline-block w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white font-extrabold px-8 py-4 rounded-xl shadow-lg transition-all text-base"
                  >
                    💬 تأكيد الطلب عبر الواتساب الآن
                  </a>
                  <div>
                    <button
                      type="button"
                      onClick={() => {
                        setIsSuccess(false);
                        setStep(1);
                      }}
                      className="text-slate-500 text-xs font-bold hover:underline py-2"
                    >
                      حساب مشروع آخر
                    </button>
                  </div>
                </div>
              ) : step === 1 ? (
                <form onSubmit={calculateEstimate} className="space-y-4 sm:space-y-5">
                  <div className="border-b border-slate-100 pb-3.5">
                    <h2 className="text-lg sm:text-2xl font-black text-slate-900">
                      حاسبة تكلفة الترميم والإنهاءات والطاقة بالبصرة
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      اختر نوع الشغل وأدخل مساحة عقارك لتحصل على التقدير الفوري:
                    </p>
                  </div>

                  {formError && (
                    <div className="bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm font-bold px-4 py-3 rounded-xl">
                      ⚠️ {formError}
                    </div>
                  )}

                  {/* اختيار نوع الشغل */}
                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 mb-2">
                      نوع الشغل المطلوب
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {SERVICE_TYPES.map((svc) => (
                        <button
                          key={svc.id}
                          type="button"
                          onClick={() => setServiceType(svc.id)}
                          className={`text-right p-3.5 rounded-2xl border-2 transition-all active:scale-[0.99] flex items-start gap-3 min-h-[64px] ${
                            serviceType === svc.id
                              ? 'border-emerald-600 bg-emerald-50'
                              : 'border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          <span className="text-2xl shrink-0">{svc.icon}</span>
                          <div>
                            <div className="font-extrabold text-sm text-slate-900">{svc.label}</div>
                            <div className="text-[11px] text-slate-500 leading-snug mt-0.5">
                              {svc.desc}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                        المنطقة أو المجمع بالبصرة
                      </label>
                      <select
                        value={district}
                        onChange={(e) => setDistrict(e.target.value)}
                        className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-base outline-none focus:border-emerald-600"
                      >
                        {ALL_BASRA_AREAS.map((areaName) => (
                          <option key={areaName} value={areaName}>
                            {areaName}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                        مساحة العقار (م²)
                      </label>
                      <input
                        type="number"
                        inputMode="numeric"
                        required
                        min="20"
                        value={space}
                        onChange={(e) => setSpace(e.target.value)}
                        className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-base outline-none focus:border-emerald-600"
                        placeholder="مثال: 120"
                      />
                    </div>
                  </div>

                  {(serviceType === 'finishing' || serviceType === 'kitchen') && (
                    <>
                      {serviceType === 'finishing' && (
                        <div>
                          <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                            الحالة الحالية للبيت أو الشقة
                          </label>
                          <select
                            value={currentCondition}
                            onChange={(e) => setCurrentCondition(e.target.value)}
                            className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-base outline-none focus:border-emerald-600"
                          >
                            <option value="skeleton">على الهيكل (بناء جديد طابوك/بلوك)</option>
                            <option value="old">بيت أو شقة قديمة (تحتاج ترميم وتجديد شامل)</option>
                            <option value="partial">ترميم جزئي (صبغ، سيراميك، صحيات، سقوف ثانوية)</option>
                          </select>
                        </div>
                      )}

                      <div>
                        <label className="block text-xs font-extrabold text-slate-700 mb-2">
                          مستوى الإنهاءات والمواد
                        </label>
                        <div className="grid grid-cols-3 gap-2">
                          {[
                            { id: 'commercial', icon: '🥉', title: 'اقتصادي' },
                            { id: 'deluxe', icon: '🥈', title: 'درجة أولى' },
                            { id: 'super_deluxe', icon: '🥇', title: 'VIP فاخر' },
                          ].map((lvl) => (
                            <button
                              key={lvl.id}
                              type="button"
                              onClick={() => setDesiredFinish(lvl.id)}
                              className={`p-3 rounded-xl border-2 text-center transition-all active:scale-[0.98] ${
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
                    <label className="flex items-center gap-3 bg-amber-50 p-3.5 rounded-xl border border-amber-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={includeSolar}
                        onChange={(e) => setIncludeSolar(e.target.checked)}
                        className="w-5 h-5 accent-emerald-600 shrink-0"
                      />
                      <span className="text-xs sm:text-sm font-bold text-slate-800">
                        أضف تسعيرة منظومة طاقة شمسية كاملة ويا الشغل ☀️
                      </span>
                    </label>
                  )}

                  <button
                    type="submit"
                    className="w-full bg-slate-900 hover:bg-emerald-600 active:scale-[0.99] text-white font-extrabold text-base py-4 rounded-xl transition-all shadow-lg min-h-[54px]"
                  >
                    احسب التكلفة التقديرية الآن 📊
                  </button>

                  <a
                    href={waQuickVoiceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block w-full text-center bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-extrabold text-xs sm:text-sm py-3.5 rounded-xl transition-all"
                  >
                    🎙️ مستعجل؟ دزّ بصمة صوتية مباشرة بالواتساب واحصل على 3 عروض
                  </a>
                </form>
              ) : (
                <form onSubmit={handleSubmitLead} className="space-y-4 sm:space-y-5 text-center">
                  <div className="flex justify-between items-center gap-2">
                    <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-full truncate">
                      {selectedServiceLabel} • {district}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setFormError('');
                        setStep(1);
                      }}
                      className="text-xs font-bold text-slate-500 hover:text-slate-900 shrink-0 py-1 px-2"
                    >
                      تعديل ←
                    </button>
                  </div>

                  <h3 className="text-base sm:text-lg font-extrabold text-slate-800">
                    التكلفة التقديرية العادلة في البصرة:
                  </h3>

                  <div className="bg-slate-900 text-white py-5 sm:py-6 px-4 rounded-2xl border-b-4 border-emerald-500 shadow-lg">
                    <div className="text-2xl sm:text-4xl font-black text-emerald-400" dir="ltr">
                      ${estimatedMin.toLocaleString()} - ${estimatedMax.toLocaleString()}
                    </div>
                    <p className="text-xs text-slate-300 mt-2 font-semibold">
                      تقريباً {Math.round((estimatedMin * USD_TO_IQD_MARKET) / 1_000_000)} إلى{' '}
                      {Math.round((estimatedMax * USD_TO_IQD_MARKET) / 1_000_000)} مليون دينار عراقي
                    </p>
                  </div>

                  <div className="bg-emerald-50 border border-emerald-200 p-3.5 sm:p-4 rounded-2xl text-right text-xs sm:text-sm text-emerald-900 font-semibold leading-relaxed">
                    💡 نربطك مجاناً ويه <strong>3 شركات وخلفات مضبوطين بالبصرة</strong> حتى يقارنولك السعر والمواد بدون أي التزام مالي عليك.
                  </div>

                  {formError && (
                    <div className="bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm font-bold px-4 py-3 rounded-xl text-right">
                      ⚠️ {formError}
                    </div>
                  )}

                  <div className="space-y-3 text-right">
                    <input
                      type="tel"
                      inputMode="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="رقم الواتساب (مثال: 077xxxxxxxx)"
                      className="w-full p-4 rounded-xl bg-slate-50 border-2 border-slate-200 focus:border-emerald-600 font-bold text-center text-base outline-none"
                      dir="ltr"
                    />
                    <textarea
                      rows={2}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="ملاحظات إضافية أو موعد الشغل المطلوب (اختياري)..."
                      className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-medium text-base outline-none focus:border-emerald-600"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] disabled:bg-slate-400 text-white font-extrabold text-base py-4 rounded-xl shadow-lg transition-all min-h-[54px]"
                  >
                    {isSubmitting ? 'جاري إرسال طلبك...' : 'اطلب 3 عروض أسعار مجانية الآن 👷‍♂️'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>

        {/* بوابة تسجيل الشركات والخلفات والمقاولين بالبصرة */}
        <div
          id="partner-register"
          className="mt-10 sm:mt-16 bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-10 scroll-mt-24"
        >
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 items-center">
            <div>
              <span className="inline-block bg-amber-500/20 text-amber-300 text-xs font-extrabold px-3 py-1 rounded-full mb-3">
                لشركات المقاولات والورش والخلفات بالبصرة
              </span>
              <h2 className="text-xl sm:text-3xl font-black mb-3">
                استلم زبائن جادّين بمنطقتك — وأول زبونين مجاناً!
              </h2>
              <p className="text-slate-400 text-sm leading-relaxed">
                سجّل اسمك أو ورشتك ويانا بموقع «عقار مَخْرَج». نرتّبلك تفاصيل الزبون ومساحة شغله قبل لا ندزّلك رقمه، وتجرّب أول زبونين مجاناً بدون أي عمولة حتى تشوف جودة الطلبات بنفسك.
              </p>
            </div>

            <div>
              {partnerSuccess ? (
                <div className="bg-emerald-950/80 border border-emerald-500/40 p-6 rounded-2xl text-center">
                  <p className="text-emerald-300 font-extrabold text-lg mb-1">
                    ✅ تم تثبيت اسمك مجاناً بالبصرة!
                  </p>
                  <p className="text-slate-300 text-xs leading-relaxed">
                    أول ما يجينا صاحب بيت يدور شغلك قريب عليك، راح يدزّلك حسين التفاصيل مباشرة على الواتساب.
                  </p>
                </div>
              ) : (
                <form onSubmit={handlePartnerRegister} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {partnerError && (
                    <div className="sm:col-span-2 bg-red-950/70 border border-red-500/40 text-red-200 text-xs font-bold px-4 py-3 rounded-xl">
                      ⚠️ {partnerError}
                    </div>
                  )}
                  <input
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="اسمك أو اسم الورشة / الشركة"
                    className="p-3.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-base font-bold outline-none focus:border-emerald-500"
                  />
                  <select
                    value={specialty}
                    onChange={(e) => setSpecialty(e.target.value)}
                    className="p-3.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-base font-bold outline-none focus:border-emerald-500"
                  >
                    <option value="إنهاءات وترميم (بناء، سيراميك، ديكور)">إنهاءات وترميم (بناء، سيراميك، ديكور)</option>
                    <option value="طاقة شمسية">طاقة شمسية</option>
                    <option value="سبالت وتبريد مركزي">سبالت وتبريد مركزي</option>
                    <option value="مطابخ وشبابيك PVC">مطابخ وشبابيك PVC</option>
                    <option value="عزل أسطح وإيزوكام">عزل أسطح وإيزوكام</option>
                    <option value="حدادة وألمنيوم وأبواب">حدادة وألمنيوم وأبواب</option>
                  </select>
                  <input
                    required
                    type="tel"
                    inputMode="tel"
                    dir="ltr"
                    value={partnerPhone}
                    onChange={(e) => setPartnerPhone(e.target.value)}
                    placeholder="رقم الواتساب (077xxxxxxxx)"
                    className="p-3.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-base font-bold text-left outline-none focus:border-emerald-500"
                  />
                  <input
                    type="text"
                    value={partnerDistrict}
                    onChange={(e) => setPartnerDistrict(e.target.value)}
                    placeholder="المناطق التي تشتغل بيها بالبصرة (اختياري)"
                    className="p-3.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-base font-bold outline-none focus:border-emerald-500"
                  />
                  <button
                    disabled={partnerSubmitting}
                    type="submit"
                    className="sm:col-span-2 bg-emerald-600 hover:bg-emerald-500 active:scale-[0.99] text-white font-extrabold py-4 rounded-xl text-base transition-all min-h-[54px]"
                  >
                    {partnerSubmitting ? 'جاري التسجيل...' : 'سجّل اسمك واحصل على أول زبونين مجاناً ←'}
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