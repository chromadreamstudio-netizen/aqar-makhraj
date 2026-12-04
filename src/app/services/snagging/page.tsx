'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import Navbar from '@/components/Navbar';
import { supabase } from '@/lib/supabase';
import { ADMIN_WHATSAPP, USD_TO_IQD_MARKET, notifyLead } from '@/lib/basraData';
import {
  BUYER_SHIELD_DISCOUNTED_ADDON_USD,
  BUYER_SHIELD_ORIGINAL_ADDON_USD,
  HIDDEN_DEFECTS,
  INSPECTION_DEVICES,
  SAMPLE_REPORT_FINDINGS,
  SNAGGING_CITIES,
  SNAGGING_PROPERTY_TYPES,
  calculateSnaggingPrice,
  type SnaggingCity,
  type SnaggingPropertyType,
} from '@/lib/snaggingConfig';

function mapQueryToPropertyType(raw: string | null): SnaggingPropertyType {
  const val = (raw || '').toLowerCase();
  if (val.includes('villa') || val.includes('فيلا')) return 'villa';
  if (val.includes('commercial') || val.includes('تجاري') || val.includes('بناية') || val.includes('محل')) {
    return 'commercial';
  }
  if (val.includes('house') || val.includes('بيت') || val.includes('دار') || val.includes('منزل')) {
    return 'house';
  }
  return 'apartment';
}

function mapQueryToCity(raw: string | null): SnaggingCity {
  const val = (raw || '').trim();
  if (val.includes('بغداد')) return 'بغداد';
  if (val.includes('أربيل') || val.includes('اربيل')) return 'أربيل';
  if (val && !val.includes('البصرة') && !val.includes('بصرة')) return 'محافظات أخرى';
  return 'البصرة';
}

function SnaggingContent() {
  const searchParams = useSearchParams();

  const linkedListingId = searchParams.get('listing_id') || '';
  const linkedListingTitle = searchParams.get('title') || '';
  const linkedDistrict = searchParams.get('district') || '';
  const linkedArea = searchParams.get('area') || '';
  const linkedType = searchParams.get('type');
  const linkedCity = searchParams.get('city');
  const sourcePage = searchParams.get('source') || '/services/snagging';

  const [propertyType, setPropertyType] = useState<SnaggingPropertyType>(() =>
    mapQueryToPropertyType(linkedType)
  );
  const [city, setCity] = useState<SnaggingCity>(() => mapQueryToCity(linkedCity));
  const [areaSqm, setAreaSqm] = useState<number>(() => {
    const parsed = Number(linkedArea);
    return parsed >= 50 && parsed <= 2000 ? parsed : 150;
  });
  const [bundleBuyerShield, setBundleBuyerShield] = useState<boolean>(true);
  const [activeSampleTab, setActiveSampleTab] = useState<string>(SAMPLE_REPORT_FINDINGS[0].id);

  // حقول نموذج الحجز
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [district, setDistrict] = useState(linkedDistrict);
  const [preferredDate, setPreferredDate] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(() => {
    if (linkedDistrict) setDistrict(linkedDistrict);
    if (linkedType) setPropertyType(mapQueryToPropertyType(linkedType));
    if (linkedCity) setCity(mapQueryToCity(linkedCity));
    const parsed = Number(linkedArea);
    if (parsed >= 50 && parsed <= 2000) setAreaSqm(parsed);
  }, [linkedDistrict, linkedType, linkedCity, linkedArea]);

  const pricing = useMemo(
    () =>
      calculateSnaggingPrice({
        propertyType,
        areaSqm,
        city,
        bundleBuyerShield,
      }),
    [propertyType, areaSqm, city, bundleBuyerShield]
  );

  const approxIqd = Math.round((pricing.totalUsd * USD_TO_IQD_MARKET) / 1000) * 1000;
  const selectedPropObj =
    SNAGGING_PROPERTY_TYPES.find((p) => p.id === propertyType) || SNAGGING_PROPERTY_TYPES[0];
  const activeFinding =
    SAMPLE_REPORT_FINDINGS.find((f) => f.id === activeSampleTab) || SAMPLE_REPORT_FINDINGS[0];

  const handlePropertyTypeChange = (nextType: SnaggingPropertyType) => {
    setPropertyType(nextType);
    if (!linkedArea) {
      const target = SNAGGING_PROPERTY_TYPES.find((p) => p.id === nextType);
      if (target) setAreaSqm(target.defaultArea);
    }
  };

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (fullName.trim().length < 2) {
      setFormError('يرجى كتابة الاسم الكريم بشكل واضح.');
      return;
    }
    if (phone.replace(/\D/g, '').length < 9) {
      setFormError('يرجى إدخال رقم واتساب عراقي صحيح حتى نؤكد موعد المهندس.');
      return;
    }

    setIsSubmitting(true);

    const { error } = await supabase.from('inspection_requests').insert([
      {
        full_name: fullName.trim(),
        phone: phone.trim(),
        city,
        district: district.trim() || null,
        property_type: propertyType,
        area_sqm: Number(areaSqm) || selectedPropObj.defaultArea,
        bundle_buyer_shield: bundleBuyerShield,
        estimated_price_usd: pricing.totalUsd,
        currency: 'USD',
        listing_id: linkedListingId || null,
        listing_title: linkedListingTitle || null,
        source_page: sourcePage,
        preferred_date: preferredDate || null,
        notes: notes.trim() || null,
        status: 'new',
      },
    ]);

    if (!error) {
      await notifyLead({
        category: bundleBuyerShield
          ? '🛡️ حجز باقة درع المشتري (فحص هندسي + فحص سند)'
          : '📐 حجز فحص هندسي مستقل قبل الشراء (Snagging)',
        summary: `${fullName.trim()} | ${city}${district ? ` - ${district.trim()}` : ''} | ${selectedPropObj.label} (${areaSqm}م²) | السعر التقديري: $${pricing.totalUsd}`,
        extra: `${linkedListingTitle ? `العقار المرتبط: ${linkedListingTitle} | ` : ''}${preferredDate ? `الموعد المفضل: ${preferredDate}` : 'موعد مرن'}`,
        phone: phone.trim(),
      });
    }

    setIsSubmitting(false);

    if (error) {
      setFormError('حدث خطأ مؤقت أثناء تسجيل الحجز، يرجى المحاولة مجدداً أو تأكيده مباشرة عبر الواتساب.');
    } else {
      setIsSuccess(true);
    }
  };

  const waConfirmUrl = `https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent(
    `السلام عليكم عقار مخرج، حجزت ${
      bundleBuyerShield ? 'باقة درع المشتري (فحص هندسي + فحص سند)' : 'فحصاً هندسياً مستقلاً قبل الشراء'
    } في ${city}${district ? ` - ${district}` : ''} | نوع العقار: ${selectedPropObj.label} (${areaSqm}م²) | التكلفة التقديرية: $${pricing.totalUsd}${
      linkedListingTitle ? ` | العقار: ${linkedListingTitle}` : ''
    }. الاسم: ${fullName || 'غير محدد'}`
  )}`;

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 font-sans pb-20 overflow-x-hidden" dir="rtl">
      <Navbar />

      {/* 1) HERO SECTION */}
      <section className="relative bg-slate-950 text-white overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(16,185,129,0.22),transparent_48%),radial-gradient(circle_at_bottom_right,rgba(245,158,11,0.18),transparent_45%)]" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-20">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-extrabold mb-5">
              <span>📐 شبكة الثقة الهندسية — البصرة • بغداد • أربيل • المحافظات</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-black leading-tight mb-5">
              لا تستلم المفتاح ولا تدفع <span className="text-amber-400">العربون</span> قبل{' '}
              <span className="text-emerald-400">الفحص الهندسي المستقل</span>!
            </h1>

            <p className="text-slate-200 text-sm sm:text-lg leading-relaxed mb-7 max-w-2xl">
              نفحص شقتك أو بيتك بأحدث الأجهزة (كاميرا حرارية، مقياس رطوبة، ميزان ليزر، وفاحص التأريض والكهرباء) ونسلّمك تقريراً هندسياً مصوّراً يُجبر المطور على إصلاح العيوب مجاناً أو يمنحك قوة تفاوضية لتخفيض السعر بآلاف الدولارات.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl">
              <a
                href="#calculator"
                className="w-full text-center bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black px-6 py-4 rounded-2xl text-sm sm:text-base shadow-lg shadow-emerald-500/25 transition"
              >
                🧮 احسب تكلفة الفحص واحجز الآن
              </a>
              <a
                href="#sample-report"
                className="w-full text-center bg-white/10 hover:bg-white/20 border border-white/25 text-white font-extrabold px-6 py-4 rounded-2xl text-sm sm:text-base backdrop-blur-sm transition"
              >
                📄 شاهد نموذج التقرير الهندسي
              </a>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mt-10">
            {[
              { k: 'حماية مزدوجة', v: 'فحص هندسي بالأجهزة + فحص السند القانوني' },
              { k: 'بدون تكسير', v: 'تصوير حراري ورطوبة يكشف المخفي خلف الجدران' },
              { k: 'توفير آلاف $', v: 'تقرير مصوّر يجبر المطور أو البائع على الإصلاح' },
              { k: 'حياد 100%', v: 'مهندس مستقل يعمل لمصلحتك وحدك قبل الدفع' },
            ].map((item) => (
              <div
                key={item.k}
                className="bg-white/5 border border-white/10 backdrop-blur-md rounded-2xl p-4"
              >
                <div className="text-amber-400 font-black text-base">{item.k}</div>
                <div className="text-slate-300 text-xs mt-1 leading-relaxed">{item.v}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* شريط العقار المرتبط تلقائياً عند القدوم من صفحة خريطة أو فرص */}
      {linkedListingTitle && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
          <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-xs font-black text-amber-800 mb-1">
                ✓ تم ربط بيانات العقار تلقائياً بنموذج الفحص الهندسي:
              </div>
              <div className="text-sm sm:text-base font-black text-slate-900">
                {linkedListingTitle}
                {linkedDistrict ? ` — ${linkedDistrict}` : ''}
              </div>
            </div>
            <a
              href="#booking-form"
              className="shrink-0 text-center bg-slate-900 hover:bg-emerald-600 text-white font-extrabold text-xs px-4 py-2.5 rounded-xl transition"
            >
              أكمل حجز الفحص لهذا العقار ↓
            </a>
          </div>
        </section>
      )}

      {/* 2) العيوب الخفية + الأجهزة الهندسية */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="max-w-3xl mb-10">
          <span className="text-emerald-700 font-black text-xs bg-emerald-100 px-3 py-1 rounded-full">
            ما لا تراه العين المجردة عند المعاينة
          </span>
          <h2 className="text-2xl sm:text-4xl font-black text-slate-900 mt-3">
            4 عيوب خفية تكلفك آلاف الدولارات بعد الشراء.. نكشفها قبل التوقيع
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-12">
          {HIDDEN_DEFECTS.map((defect) => (
            <div
              key={defect.title}
              className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm hover:border-emerald-400 hover:shadow-lg transition"
            >
              <div className="flex items-center justify-between mb-4">
                <span className="text-3xl">{defect.icon}</span>
                <span className="text-[11px] font-black bg-amber-50 text-amber-800 border border-amber-200 px-2.5 py-1 rounded-full">
                  {defect.badge}
                </span>
              </div>
              <h3 className="text-base font-black text-slate-900 mb-2">{defect.title}</h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{defect.desc}</p>
            </div>
          ))}
        </div>

        <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-7">
            <div>
              <span className="text-amber-400 font-black text-xs uppercase bg-amber-400/10 border border-amber-400/30 px-3 py-1 rounded-full">
                معدات الفحص الهندسي الاحترافية
              </span>
              <h3 className="text-xl sm:text-3xl font-black mt-3">
                أجهزتنا تكشف الحقيقة بالأرقام والصور الحرارية
              </h3>
            </div>
            <span className="text-xs text-slate-300 font-bold">
              فحص كامل يتضمن أكثر من 65 نقطة تحقق هندسية
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {INSPECTION_DEVICES.map((dev) => (
              <div
                key={dev.name}
                className="bg-slate-800/80 border border-slate-700 rounded-2xl p-5"
              >
                <div className="text-3xl mb-3">{dev.icon}</div>
                <h4 className="font-black text-sm sm:text-base text-white mb-2">{dev.name}</h4>
                <p className="text-xs text-slate-300 leading-relaxed">{dev.role}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3) حاسبة التسعير الفورية + نموذج الحجز المربوط مباشرة */}
      <section id="calculator" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* الحاسبة التفاعلية */}
          <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xl space-y-6">
            <div>
              <span className="text-emerald-700 font-black text-xs bg-emerald-100 px-3 py-1 rounded-full">
                حاسبة تسعير فورية وشفافة
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-3">
                احسب تكلفة الفحص الهندسي لعقارك بـ 10 ثوانٍ
              </h2>
            </div>

            {/* نوع العقار */}
            <div>
              <label className="block text-xs font-extrabold text-slate-700 mb-2">
                1. اختر نوع العقار
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                {SNAGGING_PROPERTY_TYPES.map((item) => {
                  const active = propertyType === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handlePropertyTypeChange(item.id)}
                      className={`text-right p-3.5 rounded-2xl border-2 transition ${
                        active
                          ? 'border-emerald-600 bg-emerald-50/70'
                          : 'border-slate-200 bg-slate-50 hover:border-slate-300'
                      }`}
                    >
                      <div className="font-black text-sm text-slate-900">{item.label}</div>
                      <div className="text-[11px] font-semibold text-slate-500 mt-0.5">
                        {item.subtitle}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* المدينة والمساحة */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-2">
                  2. المدينة / المحافظة
                </label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value as SnaggingCity)}
                  className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-base outline-none focus:border-emerald-600"
                >
                  {SNAGGING_CITIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-extrabold text-slate-700">
                    3. المساحة التقريبية (م²)
                  </label>
                  <span className="text-xs font-black text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-lg">
                    {areaSqm} م²
                  </span>
                </div>
                <input
                  type="number"
                  inputMode="numeric"
                  min={50}
                  max={2000}
                  value={areaSqm}
                  onChange={(e) => setAreaSqm(Math.max(50, Number(e.target.value) || 50))}
                  className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-base outline-none focus:border-emerald-600"
                />
                <input
                  type="range"
                  min={60}
                  max={800}
                  step={10}
                  value={Math.min(800, areaSqm)}
                  onChange={(e) => setAreaSqm(Number(e.target.value))}
                  className="w-full mt-2 accent-emerald-600 cursor-pointer"
                />
              </div>
            </div>

            {/* باقة درع المشتري */}
            <div
              onClick={() => setBundleBuyerShield((prev) => !prev)}
              className={`cursor-pointer rounded-2xl p-4 sm:p-5 border-2 transition ${
                bundleBuyerShield
                  ? 'border-amber-400 bg-gradient-to-br from-amber-50 to-yellow-50 shadow-sm'
                  : 'border-slate-200 bg-slate-50 hover:border-amber-300'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={bundleBuyerShield}
                    onChange={(e) => setBundleBuyerShield(e.target.checked)}
                    onClick={(e) => e.stopPropagation()}
                    className="mt-1 w-5 h-5 accent-emerald-600 rounded cursor-pointer"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-black text-sm sm:text-base text-slate-900">
                        🛡️ فعّل «باقة درع المشتري» (هندسي + قانوني)
                      </span>
                      <span className="text-[11px] font-black bg-amber-400 text-slate-950 px-2 py-0.5 rounded-full">
                        خصم 30% — الأكثر طلباً
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 font-semibold mt-1 leading-relaxed">
                      ادمج الفحص الهندسي بالأجهزة مع <strong>فحص السند القانوني (شبكة الثقة)</strong> قبل دفع العربون مقابل{' '}
                      <span className="line-through text-slate-400">${BUYER_SHIELD_ORIGINAL_ADDON_USD}</span>{' '}
                      <strong className="text-emerald-700">+${BUYER_SHIELD_DISCOUNTED_ADDON_USD} فقط</strong>.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* ملخص التكلفة الحية */}
            <div className="bg-slate-950 text-white rounded-2xl p-5 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-bold text-slate-300">
                    التكلفة التقديرية الشاملة للتقرير المصوّر ({pricing.turnaround})
                  </div>
                  <div className="flex items-baseline gap-3 mt-1.5">
                    <span className="text-3xl sm:text-4xl font-black text-emerald-400">
                      ${pricing.totalUsd}
                    </span>
                    <span className="text-xs sm:text-sm font-bold text-slate-300">
                      ≈ {approxIqd.toLocaleString('en-US')} دينار عراقي
                    </span>
                  </div>
                </div>

                <div className="text-xs space-y-1 text-slate-300 font-semibold border-t sm:border-t-0 sm:border-r border-slate-800 pt-3 sm:pt-0 sm:pr-4">
                  <div>• الفحص الهندسي: ${pricing.engineeringUsd}</div>
                  {bundleBuyerShield ? (
                    <div className="text-amber-400 font-black">
                      • فحص السند (درع المشتري): +${pricing.shieldAddonUsd} (وفّرت ${pricing.savingsUsd})
                    </div>
                  ) : (
                    <div className="text-slate-400">• فحص السند القانوني: غير مضاف</div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* نموذج الحجز المباشر في Supabase */}
          <div
            id="booking-form"
            className="lg:col-span-5 bg-white rounded-3xl p-6 sm:p-8 border-2 border-emerald-600/25 shadow-xl"
          >
            {isSuccess ? (
              <div className="text-center py-4 space-y-5">
                <div className="text-5xl">✅</div>
                <h3 className="text-2xl font-black text-emerald-700">
                  تم تسجيل طلب الفحص الهندسي بنجاح!
                </h3>
                <p className="text-sm text-slate-600 font-medium leading-relaxed">
                  استلم فريقنا الهندسي طلبك لـ <strong>{selectedPropObj.label}</strong> في{' '}
                  <strong>
                    {city}
                    {district ? ` (${district})` : ''}
                  </strong>{' '}
                  بتكلفة تقديرية <strong>${pricing.totalUsd}</strong>، وسيتواصل معك المنسق خلال دقائق لتأكيد الموعد.
                </p>

                <a
                  href={waConfirmUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black py-3.5 px-4 rounded-2xl text-sm shadow-lg transition"
                >
                  💬 أرسل موقع العقار الآن على الواتساب لتثبيت الموعد
                </a>

                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-right space-y-2">
                  <div className="text-xs font-black text-amber-900">
                    🛠️ هل العقار يحتاج ترميم أو عزل أو منظومة طاقة شمسية بعد الاستلام؟
                  </div>
                  <p className="text-xs text-slate-700 font-semibold leading-relaxed">
                    استفد من نتائج التقرير الهندسي واطلب 3 عروض أسعار تنافسية من شركات وخلفات موثّقين بـ 0% عمولة.
                  </p>
                  <Link
                    href="/services"
                    className="inline-block text-xs font-black text-emerald-700 underline"
                  >
                    احسب تكلفة الإنهاءات والطاقة الشمسية مجاناً ←
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleBookingSubmit} className="space-y-4">
                <div>
                  <span className="text-xs font-black text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                    حجز مهندس مستقل — بدون دفع مسبق الآن
                  </span>
                  <h3 className="text-xl font-black text-slate-900 mt-2">
                    احجز موعد الفحص الهندسي
                  </h3>
                  <p className="text-xs text-slate-500 font-semibold mt-0.5">
                    يُرسل الطلب مباشرة لقسم الهندسة ويتم تأكيد الموعد عبر الواتساب.
                  </p>
                </div>

                {formError && (
                  <div className="bg-red-50 border border-red-200 text-red-700 text-xs font-bold p-3 rounded-xl">
                    ⚠️ {formError}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-extrabold text-slate-700 mb-1">
                    الاسم الكامل *
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="مثال: علي حسين"
                    className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-base outline-none focus:border-emerald-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-extrabold text-slate-700 mb-1">
                    رقم الواتساب للتواصل *
                  </label>
                  <input
                    type="tel"
                    inputMode="tel"
                    dir="ltr"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="077xxxxxxxx"
                    className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-base text-center outline-none focus:border-emerald-600"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 mb-1">
                      المنطقة أو اسم المجمع
                    </label>
                    <input
                      type="text"
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      placeholder="مثال: الجزائر / مجمع الفرح"
                      className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-base outline-none focus:border-emerald-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 mb-1">
                      التاريخ المفضل (اختياري)
                    </label>
                    <input
                      type="date"
                      value={preferredDate}
                      onChange={(e) => setPreferredDate(e.target.value)}
                      className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-base outline-none focus:border-emerald-600"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-extrabold text-slate-700 mb-1">
                    ملاحظات إضافية (اختياري)
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="مثال: استلام مفتاح من الشركة المطورة الأسبوع القادم، أريد التركيز على السطح والكهرباء..."
                    className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 font-medium text-base outline-none focus:border-emerald-600"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-400 text-white font-black py-4 rounded-2xl text-sm sm:text-base shadow-lg transition"
                >
                  {isSubmitting
                    ? 'جاري تسجيل الحجز...'
                    : `تأكيد حجز الفحص ($${pricing.totalUsd}) 🚀`}
                </button>

                <p className="text-[11px] text-center text-slate-500 font-semibold">
                  🔒 بياناتك سرية بالكامل ولن تُشارك مع البائع أو المطور العقاري.
                </p>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* 4) معاينة تفاعلية لنموذج التقرير الهندسي المصوّر + Cross-Sell */}
      <section id="sample-report" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
          <div className="bg-slate-900 text-white p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <span className="text-xs font-black text-emerald-300 bg-emerald-500/15 border border-emerald-400/30 px-3 py-1 rounded-full">
                معاينة حية لنموذج التقرير (Sample Report Preview)
              </span>
              <h2 className="text-2xl sm:text-3xl font-black mt-3">
                هكذا يبدو التقرير الهندسي الذي تستلمه بصيغة PDF خلال 24 ساعة
              </h2>
            </div>
            <div className="bg-white/10 border border-white/15 rounded-2xl px-4 py-3 text-xs shrink-0">
              <div className="text-slate-300 font-bold">مثال حقيقي: شقة 160م² — البصرة</div>
              <div className="text-amber-400 font-black text-sm mt-0.5">
                قوة تفاوضية مكتشفة: $2,750 – $4,550
              </div>
            </div>
          </div>

          {/* أزرار التبويب التفاعلية */}
          <div className="p-4 sm:p-6 border-b border-slate-100 flex items-center gap-2 overflow-x-auto bg-slate-50">
            {SAMPLE_REPORT_FINDINGS.map((finding) => {
              const active = finding.id === activeSampleTab;
              return (
                <button
                  key={finding.id}
                  type="button"
                  onClick={() => setActiveSampleTab(finding.id)}
                  className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold whitespace-nowrap transition ${
                    active
                      ? 'bg-slate-900 text-white shadow'
                      : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {finding.tabLabel}
                </button>
              );
            })}
          </div>

          {/* جسم المعاينة */}
          <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`text-xs font-black px-3 py-1 rounded-full ${
                    activeFinding.severity === 'critical'
                      ? 'bg-red-100 text-red-800 border border-red-200'
                      : activeFinding.severity === 'medium'
                      ? 'bg-amber-100 text-amber-900 border border-amber-200'
                      : 'bg-sky-100 text-sky-900 border border-sky-200'
                  }`}
                >
                  {activeFinding.severityLabel}
                </span>
                <span className="text-xs font-bold text-slate-500">
                  📍 الموقع: {activeFinding.zone}
                </span>
              </div>

              <h3 className="text-xl sm:text-2xl font-black text-slate-900">
                {activeFinding.issueTitle}
              </h3>

              <p className="text-sm text-slate-600 leading-relaxed">{activeFinding.technicalNote}</p>

              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4">
                <div className="text-xs font-black text-emerald-900 mb-1">
                  ✅ التوصية الهندسية الإلزامية قبل الاستلام:
                </div>
                <p className="text-xs sm:text-sm text-emerald-950 font-semibold">
                  {activeFinding.actionRequired}
                </p>
              </div>
            </div>

            <div className="lg:col-span-5 bg-slate-950 text-white rounded-2xl p-5 space-y-4 border border-slate-800">
              <div className="flex items-center justify-between text-xs border-b border-slate-800 pb-3">
                <span className="text-slate-400 font-bold">الجهاز المستخدم</span>
                <span className="text-emerald-400 font-extrabold">{activeFinding.deviceUsed}</span>
              </div>

              <div className="bg-slate-900 rounded-xl p-4 border border-slate-800">
                <div className="text-[11px] font-bold text-slate-400 mb-1">قراءة الجهاز الميدانية:</div>
                <div className="text-sm font-black text-amber-400">{activeFinding.reading}</div>
              </div>

              <div className="flex items-center justify-between bg-white/5 rounded-xl p-4">
                <span className="text-xs font-bold text-slate-300">كلفة الإصلاح / خصم السعر التقديري:</span>
                <span className="text-base font-black text-white">{activeFinding.estimatedRepairUsd}</span>
              </div>

              <a
                href="#booking-form"
                className="block w-full text-center bg-amber-400 hover:bg-amber-300 text-slate-950 font-black py-3 rounded-xl text-xs sm:text-sm transition"
              >
                احجز نفس الفحص لعقارك قبل الدفع ←
              </a>
            </div>
          </div>

          {/* شريط البيع المتقاطع (Cross-Sell) لخدمات الإنهاءات والطاقة الشمسية */}
          <div className="bg-gradient-to-l from-emerald-700 via-emerald-800 to-slate-950 text-white p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="max-w-2xl">
              <div className="text-xs font-black text-amber-300 mb-1">
                🛠️ تكامل منظومة عقار مخرج (من الفحص إلى الإصلاح والتجهيز)
              </div>
              <h3 className="text-lg sm:text-xl font-black">
                كشف التقرير ضعف عزل أو حاجة لترميم أو منظومة طاقة شمسية؟
              </h3>
              <p className="text-xs sm:text-sm text-emerald-100 mt-1">
                حوّل بنود التقرير مباشرة إلى 3 شركات وخلفات موثّقين وتنافس على أفضل سعر إصلاح وإنهاءات وطاقة شمسية بـ 0% عمولة.
              </p>
            </div>
            <Link
              href="/services"
              className="shrink-0 text-center bg-white hover:bg-amber-400 text-slate-950 font-black px-6 py-3.5 rounded-2xl text-sm transition"
            >
              اطلب 3 عروض إصلاح وطاقة مجاناً ←
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}

export default function SnaggingPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center font-bold text-slate-600" dir="rtl">
          جاري تحميل حاسبة الفحص الهندسي المستقل...
        </div>
      }
    >
      <SnaggingContent />
    </Suspense>
  );
}