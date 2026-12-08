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
    label: 'تشطيب وترميم بيت / شقة',
    icon: '🏗️',
    desc: 'صبغ، سيراميك، سقوف ثانوية، صحيات وتجديد شامل',
  },
  {
    id: 'building',
    label: 'بناء هيكل / بتلو / محلات',
    icon: '🧱',
    desc: 'إعداد أرض وبتلو، بناء بلوك طابق أو طابقين، أو محلات تجارية',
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
    desc: 'تأسيس وتجهيز سبالت وتبريد لصيف البصرة الـ 52°',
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

const DEFAULT_DISTRICT =
  BASRA_DISTRICTS[6]?.name || BASRA_DISTRICTS[0]?.name || 'الجزائر';

function normalizeIraqiPhone(raw: string): string {
  const arabicDigits = '٠١٢٣٤٥٦٧٨٩';
  const persianDigits = '۰۱۲۳۴۵۶۷۸۹';
  let cleaned = raw
    .split('')
    .map((ch) => {
      const arIdx = arabicDigits.indexOf(ch);
      if (arIdx !== -1) return String(arIdx);
      const faIdx = persianDigits.indexOf(ch);
      if (faIdx !== -1) return String(faIdx);
      return ch;
    })
    .join('')
    .replace(/[^\d]/g, '');

  if (cleaned.startsWith('00964')) cleaned = cleaned.slice(2);
  if (cleaned.startsWith('07') && cleaned.length === 11) {
    cleaned = `964${cleaned.slice(1)}`;
  } else if (cleaned.startsWith('7') && cleaned.length === 10) {
    cleaned = `964${cleaned}`;
  }
  return cleaned;
}

function formatIqdFromUsd(usdAmount: number): string {
  const iqd = Math.round(usdAmount * (USD_TO_IQD_MARKET || 1500));
  if (iqd >= 1_000_000) {
    const millions = iqd / 1_000_000;
    return `${millions.toFixed(millions >= 10 || millions % 1 === 0 ? 0 : 1)} مليون`;
  }
  return `${Math.round(iqd / 1000).toLocaleString('en-US')} ألف`;
}

function trackMetaEvent(
  eventName: string,
  params?: Record<string, string | number>
) {
  if (typeof window === 'undefined') return;
  const fbq = (window as unknown as { fbq?: (...args: unknown[]) => void }).fbq;
  if (typeof fbq === 'function') {
    fbq('track', eventName, params || {});
  }
}

export default function ServicesPage() {
  const calculatorRef = useRef<HTMLDivElement>(null);

  const [step, setStep] = useState(1);
  const [serviceType, setServiceType] = useState('finishing');
  const [district, setDistrict] = useState(DEFAULT_DISTRICT);
  const [space, setSpace] = useState('150');
  const [currentCondition, setCurrentCondition] = useState('old');
  const [buildScope, setBuildScope] = useState('structure_2');
  const [desiredFinish, setDesiredFinish] = useState('deluxe');
  const [includeSolar, setIncludeSolar] = useState(false);
  const [notes, setNotes] = useState('');
  const [phone, setPhone] = useState('');
  const [websiteTrap, setWebsiteTrap] = useState(''); // Honeypot لمكافحة السبام

  const [estimatedMin, setEstimatedMin] = useState(0);
  const [estimatedMax, setEstimatedMax] = useState(0);
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const cleanAdminWa = normalizeIraqiPhone(String(ADMIN_WHATSAPP || '9647726394755'));

  const calculateEstimate = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const area = Number(space) || 0;
    if (area < 20 || area > 5000) {
      setFormError('يرجى إدخال مساحة صحيحة بين 20 و 5000 متر مربع.');
      return;
    }

    let minTotal = 0;
    let maxTotal = 0;

    if (serviceType === 'finishing') {
      let rate = 110;
      if (currentCondition === 'skeleton') {
        rate =
          desiredFinish === 'commercial'
            ? 95
            : desiredFinish === 'deluxe'
            ? 150
            : 225;
      } else if (currentCondition === 'old') {
        rate =
          desiredFinish === 'commercial'
            ? 110
            : desiredFinish === 'deluxe'
            ? 170
            : 250;
      } else {
        rate =
          desiredFinish === 'commercial'
            ? 50
            : desiredFinish === 'deluxe'
            ? 85
            : 130;
      }
      minTotal = area * rate * 0.88;
      maxTotal = area * rate * 1.12;
      if (includeSolar) {
        minTotal += 2800;
        maxTotal += 4200;
      }
    } else if (serviceType === 'building') {
      if (buildScope === 'betlo') {
        // إعداد أرض ودفن وحدل وبتلو بالبصرة
        minTotal = area * 55;
        maxTotal = area * 95;
      } else if (buildScope === 'structure_1') {
        // هيكل أسود طابق واحد
        minTotal = area * 230;
        maxTotal = area * 310;
      } else if (buildScope === 'structure_2') {
        // هيكل طابق واحد بأساس يتحمل طابقين
        minTotal = area * 265;
        maxTotal = area * 355;
      } else {
        // محلات تجارية هيكل أو تسليم مفتاح مبدئي
        minTotal = area * 260;
        maxTotal = area * 390;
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
      minTotal =
        desiredFinish === 'commercial'
          ? 1600
          : desiredFinish === 'deluxe'
          ? 2800
          : 4500;
      maxTotal = minTotal * 1.35;
    } else {
      minTotal = area * 12;
      maxTotal = area * 20;
    }

    setEstimatedMin(Math.round(minTotal));
    setEstimatedMax(Math.round(maxTotal));
    setStep(2);

    trackMetaEvent('ViewContent', {
      content_name: `calculator_${serviceType}`,
      district,
      value: Math.round(minTotal),
      currency: 'USD',
    });

    setTimeout(() => {
      calculatorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const handleSubmitLead = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    // إيقاف سبام البوتات بصمت
    if (websiteTrap.trim()) {
      setIsSuccess(true);
      return;
    }

    const normalizedPhone = normalizeIraqiPhone(phone);
    if (normalizedPhone.length < 10 || normalizedPhone.length > 15) {
      setFormError('يرجى إدخال رقم واتساب عراقي صحيح (مثال: 077xxxxxxxx).');
      return;
    }

    setIsSubmitting(true);

    const svcObj = SERVICE_TYPES.find((s) => s.id === serviceType);
    const effectiveCondition =
      serviceType === 'building' ? buildScope : currentCondition;

    const { error } = await supabase.from('service_requests').insert([
      {
        service_type: serviceType,
        district,
        area_sqm: Number(space) || 0,
        current_condition: effectiveCondition,
        finish_level: desiredFinish,
        include_solar: serviceType === 'solar' ? true : includeSolar,
        estimated_min_usd: estimatedMin,
        estimated_max_usd: estimatedMax,
        notes: notes.trim() || null,
        phone_number: normalizedPhone,
        status: 'new',
      },
    ]);

    if (!error) {
      trackMetaEvent('Lead', {
        content_name: svcObj?.label || serviceType,
        district,
        value: estimatedMin,
        currency: 'USD',
      });

      await notifyLead({
        category: `🛠️ طلب ${svcObj?.label || serviceType} (عميل حاسبة التكلفة)`,
        summary: `المنطقة: ${district} | المساحة: ${space}م² | التقدير: $${estimatedMin.toLocaleString()} - $${estimatedMax.toLocaleString()}`,
        extra: `التفصيل: ${effectiveCondition} | المستوى: ${desiredFinish} | طاقة شمسية: ${
          includeSolar || serviceType === 'solar' ? 'نعم' : 'لا'
        } ${notes ? '| ملاحظات: ' + notes : ''}`,
        phone: normalizedPhone,
      });
    }

    setIsSubmitting(false);
    if (error) {
      setFormError('حدث خطأ مؤقت أثناء الحفظ، جرب مرة ثانية أو راسلنا واتساب مباشرة.');
    } else {
      setIsSuccess(true);
    }
  };

  const selectedServiceLabel =
    SERVICE_TYPES.find((s) => s.id === serviceType)?.label || 'تشطيب وترميم';

  const waConfirmUrl = `https://wa.me/${cleanAdminWa}?text=${encodeURIComponent(
    `السلام عليكم فريق عقار مَخْرَج بالبصرة، حسبت تكلفة (${selectedServiceLabel}) في (${district}) بمساحة ${space}م² (التقدير بين $${estimatedMin.toLocaleString()} و$${estimatedMax.toLocaleString()})، وأريد أستلم 3 عروض أسعار واضحة ومجانية.`
  )}`;

  const waQuickVoiceUrl = `https://wa.me/${cleanAdminWa}?text=${encodeURIComponent(
    `السلام عليكم فريق عقار مَخْرَج، أريد 3 عروض أسعار لمشروع (${selectedServiceLabel}) في البصرة - ${district}، راح أدزلكم التفاصيل ببصمة صوتية:`
  )}`;

  return (
    <main className="min-h-screen bg-slate-950 text-white font-sans overflow-x-hidden" dir="rtl">
      <Navbar />

      <section className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-6 sm:py-10 lg:py-14">
        {/* القسم الرئيسي في الصدارة مباشرة: الوعد + حاسبة التكلفة */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
          {/* العمود الأيمن: العنوان وضمانات العميل */}
          <div className="lg:col-span-5 space-y-4 sm:space-y-5">
            <span className="inline-block bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 font-extrabold px-3.5 py-1.5 rounded-full text-xs">
              🧮 حاسبة التكلفة المجانية لأهل البصرة — 0% عمولة عليك
            </span>
            <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black leading-tight">
              لا تقبل أول سعر من مقاول..{' '}
              <span className="text-emerald-400">
                قارن 3 عروض واضحة من شركات موثّقة بالبصرة!
              </span>
            </h1>
            <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
              احسب التكلفة التقريبية لبناء هيكل، ترميم بيت، طاقة شمسية، سبالت، مطابخ أو إيزوكام خلال 10 ثوانٍ — ثم استلم 3 تسعيرات مفصّلة (بالمواد ومدة التنفيذ والضمان) مجاناً وبدون أي التزام.
            </p>

            {/* خطوات العمل الواضحة للعميل */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-2.5">
              <div className="text-xs font-black text-amber-400">كيف نحميك من فوضى الأسعار؟</div>
              <div className="space-y-2 text-xs sm:text-sm text-slate-300">
                <div className="flex items-start gap-2.5">
                  <span className="bg-emerald-500/20 text-emerald-300 font-black px-2 py-0.5 rounded-md text-xs">1</span>
                  <span>تحسب النطاق السعري العادل بالبصرة من الحاسبة المجانية.</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <span className="bg-emerald-500/20 text-emerald-300 font-black px-2 py-0.5 rounded-md text-xs">2</span>
                  <span>فريقنا الهندسي يجمع لك 3 عروض مكتوبة وموحدة المواصفات.</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <span className="bg-emerald-500/20 text-emerald-300 font-black px-2 py-0.5 rounded-md text-xs">3</span>
                  <span>تختار الأنسب براحتك — ورقمك محفوظ لدينا لا يُنشر للعامة.</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-slate-900 border border-slate-800 p-3.5 sm:p-4 rounded-2xl">
                <div className="text-xl sm:text-2xl mb-1">🛡️</div>
                <h3 className="font-bold text-xs sm:text-sm mb-1">شركات ومقاولون مدققون</h3>
                <p className="text-[11px] sm:text-xs text-slate-400 leading-relaxed">
                  نختار لك جهات لها أعمال فعلية ومعروفة داخل البصرة.
                </p>
              </div>
              <div className="bg-slate-900 border border-slate-800 p-3.5 sm:p-4 rounded-2xl">
                <div className="text-xl sm:text-2xl mb-1">🔒</div>
                <h3 className="font-bold text-xs sm:text-sm mb-1">خصوصية كاملة لرقمك</h3>
                <p className="text-[11px] sm:text-xs text-slate-400 leading-relaxed">
                  لا مكالمات عشوائية ولا إزعاج — التواصل منظّم عبر فريقنا أولاً.
                </p>
              </div>
            </div>
          </div>

          {/* العمود الأيسر: الحاسبة التفاعلية */}
          <div ref={calculatorRef} id="calculator" className="lg:col-span-7 scroll-mt-20">
            <div className="bg-white text-slate-900 p-4 sm:p-8 rounded-3xl shadow-2xl border border-slate-200">
              {isSuccess ? (
                <div className="text-center py-6 sm:py-8 space-y-5">
                  <div className="text-5xl sm:text-6xl">✅</div>
                  <h2 className="text-xl sm:text-2xl font-black text-slate-900">
                    تم استلام طلبك بالبصرة بنجاح!
                  </h2>
                  <p className="text-slate-600 text-sm font-medium max-w-md mx-auto leading-relaxed">
                    حتى نرتّب لك أدق 3 عروض أسعار من شركات معتمدة بمنطقتك خلال 24 ساعة، اضغط الزر أدناه لتأكيد الطلب على الواتساب (وتگدر تدزّ صور للموقع أو بصمة صوتية).
                  </p>
                  <a
                    href={waConfirmUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackMetaEvent('Contact', { source: 'services_success_wa' })}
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
                      حاسبة تكلفة البناء والترميم والطاقة بالبصرة
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      اختر نوع الشغل وأدخل مساحة العقار لتحصل على التقدير الفوري خلال ثوانٍ:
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
                      1. نوع الشغل المطلوب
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
                        2. المنطقة أو المجمع بالبصرة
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
                        3. مساحة العقار أو السقف (م²)
                      </label>
                      <input
                        type="number"
                        inputMode="numeric"
                        required
                        min="20"
                        max="5000"
                        value={space}
                        onChange={(e) => setSpace(e.target.value)}
                        className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-base outline-none focus:border-emerald-600"
                        placeholder="مثال: 150"
                      />
                    </div>
                  </div>

                  {serviceType === 'building' && (
                    <div>
                      <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                        4. نوع البناء المطلوب
                      </label>
                      <select
                        value={buildScope}
                        onChange={(e) => setBuildScope(e.target.value)}
                        className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-base outline-none focus:border-emerald-600"
                      >
                        <option value="structure_2">بناء هيكل طابق واحد (بأساس يتحمل طابقين مستقبلاً)</option>
                        <option value="structure_1">بناء هيكل طابق واحد فقط (كرستة وعمل)</option>
                        <option value="betlo">إعداد أرض ودفن وحدل وبتلو فقط (يتحمل طابقين)</option>
                        <option value="shops">بناء محلات تجارية</option>
                      </select>
                    </div>
                  )}

                  {(serviceType === 'finishing' || serviceType === 'kitchen') && (
                    <>
                      {serviceType === 'finishing' && (
                        <div>
                          <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                            4. الحالة الحالية للبيت أو الشقة
                          </label>
                          <select
                            value={currentCondition}
                            onChange={(e) => setCurrentCondition(e.target.value)}
                            className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-base outline-none focus:border-emerald-600"
                          >
                            <option value="skeleton">على الهيكل (بناء جديد طابوك/بلوك يحتاج تشطيب)</option>
                            <option value="old">بيت أو شقة قديمة (ترميم شامل ومعالجة رطوبة وفطور)</option>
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
                    onClick={() => trackMetaEvent('Contact', { source: 'services_voice_wa' })}
                    className="block w-full text-center bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-extrabold text-xs sm:text-sm py-3.5 rounded-xl transition-all"
                  >
                    🎙️ مستعجل؟ دزّ بصمة صوتية مباشرة بالواتساب واحصل على 3 عروض
                  </a>
                </form>
              ) : (
                <form onSubmit={handleSubmitLead} className="space-y-4 sm:space-y-5 text-center">
                  {/* حقل مخفي لمكافحة السبام */}
                  <input
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={websiteTrap}
                    onChange={(e) => setWebsiteTrap(e.target.value)}
                    className="hidden"
                    aria-hidden="true"
                  />

                  <div className="flex justify-between items-center gap-2">
                    <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-full truncate">
                      {selectedServiceLabel} • {district} ({space} م²)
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
                    <p className="text-xs sm:text-sm text-slate-200 mt-2 font-semibold">
                      تقريباً {formatIqdFromUsd(estimatedMin)} إلى {formatIqdFromUsd(estimatedMax)} دينار عراقي
                    </p>
                  </div>

                  <div className="bg-emerald-50 border border-emerald-200 p-3.5 sm:p-4 rounded-2xl text-right text-xs sm:text-sm text-emerald-900 font-semibold leading-relaxed">
                    💡 نجهّز لك مجاناً <strong>3 عروض أسعار مكتوبة وواضحة</strong> (بالمواد والمدة والضمان) من شركات معتمدة بالبصرة لتقارن بينها براحتك بدون أي عمولة عليك.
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
                      placeholder="تفاصيل إضافية: عدد الطوابق، وجود رطوبة، أو موعد التنفيذ (اختياري)..."
                      className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-medium text-base outline-none focus:border-emerald-600"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] disabled:bg-slate-400 text-white font-extrabold text-base py-4 rounded-xl shadow-lg transition-all min-h-[54px]"
                  >
                    {isSubmitting ? 'جاري حفظ طلبك...' : 'اطلب 3 عروض أسعار مجانية الآن 👷‍♂️'}
                  </button>

                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    🔒 رقمك يُستخدم فقط لإرسال عروض الأسعار عبر فريقنا ولا يُنشر للعامة. الأرقام أعلاه استرشادية وتُعتمد بدقة بعد الكشف الميداني وجدول الكميات.
                  </p>
                </form>
              )}
            </div>
          </div>
        </div>

        {/* خدمة مكملة أسفل الحاسبة: الفحص الهندسي قبل الشراء والاستلام */}
        <div className="mt-10 sm:mt-14 bg-gradient-to-l from-slate-900 via-slate-900 to-emerald-950/80 border border-amber-400/35 rounded-3xl p-5 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xl">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-amber-400 text-slate-950 font-black text-[11px] px-2.5 py-1 rounded-full">
                📐 خدمة مستقلة — الفحص الهندسي قبل الشراء (Property Snagging)
              </span>
              <span className="text-emerald-300 text-xs font-extrabold">
                البصرة • بغداد • أربيل
              </span>
            </div>
            <h2 className="text-lg sm:text-2xl font-black text-white">
              قبل أن تشتري بيتاً أو تستلم شقة أو ترمّمها.. اكشف العيوب المخفية بالكاميرا الحرارية!
            </h2>
            <p className="text-slate-300 text-xs sm:text-sm max-w-3xl">
              نفحص التسريبات والرطوبة والعزل والكهرباء بأجهزة دقيقة ونعطيك تقريراً مصوراً يحمي أموالك قبل التوقيع أو بدء الترميم.
            </p>
          </div>
          <Link
            href="/services/snagging"
            className="shrink-0 text-center bg-amber-400 hover:bg-amber-300 text-slate-950 font-black px-6 py-3.5 rounded-2xl text-sm shadow-lg transition"
          >
            احسب تكلفة الفحص الهندسي ←
          </Link>
        </div>

        {/* تنويه قانوني + رابط مهني منفصل ومنخفض البروز لبوابة الشركات (B2B) */}
        <div className="mt-8 border-t border-slate-800/80 pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-400">
          <p className="max-w-2xl leading-relaxed">
            تنويه مهني: الأرقام المعروضة في الحاسبة استرشادية حسب متوسطات سوق البصرة وتخضع للكشف الميداني وجدول الكميات. دور «عقار مَخْرَج» هو تنظيم المقارنة والتحقق المبدئي، ويكون التعاقد والضمان التنفيذي مباشراً مع الجهة المنفذة ما لم يُطلب إشراف هندسي مستقل.
          </p>
          <Link
            href="/b2b"
            className="shrink-0 text-slate-300 hover:text-emerald-400 font-bold underline underline-offset-4 transition"
          >
            هل تمثل شركة مقاولات أو مكتب هندسي؟ قدّم للاعتماد عبر بوابة الشركاء ←
          </Link>
        </div>
      </section>
    </main>
  );
}