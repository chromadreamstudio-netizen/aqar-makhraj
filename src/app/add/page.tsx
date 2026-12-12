'use client';

import { useState } from 'react';
import Link from 'next/link';
import Navbar from '../../components/Navbar';
import { supabase } from '../../lib/supabase';
import {
  ADMIN_WHATSAPP,
  BASRA_DISTRICTS,
  findBasraDistrict,
  notifyLead,
} from '../../lib/basraData';

const DEFAULT_IMAGES: Record<string, string> = {
  rent: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80',
  sale: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80',
  exit: 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=800&q=80',
  swap: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=800&q=80',
};

const ALL_BASRA_AREAS = Array.from(
  new Set([
    ...BASRA_DISTRICTS.map((d) => d.name),
    'التحسينية',
    'مناوي باشا',
    'الحكيمية',
    'الجنينة',
    'الجمهورية',
    'الساعي',
    'التنومة',
    'خمسة ميل',
    'كوت الحجاج',
    'حي الخضراء',
    'المعقل',
    'القبلة',
    'حي الحسين',
    'كرمة علي',
    'أم قصر',
    'الفاو',
    'القرنة',
    'منطقة أخرى بالبصرة',
  ])
);

export default function AddPropertyPage() {
  const [step, setStep] = useState(1);

  const [title, setTitle] = useState('');
  const [listingType, setListingType] = useState<'rent' | 'sale' | 'exit' | 'swap'>('rent');
  const [district, setDistrict] = useState(BASRA_DISTRICTS[0].name);

  const [propertyCategory, setPropertyCategory] = useState('شقة سكنية');
  const [condition, setCondition] = useState<'skeleton' | 'old' | 'normal' | 'finished' | 'vip'>('finished');
  const [areaSqm, setAreaSqm] = useState('120');
  const [rooms, setRooms] = useState('3');
  const [description, setDescription] = useState('');

  const [price, setPrice] = useState('');
  const [currency, setCurrency] = useState<'USD' | 'IQD'>('IQD');
  const [imageFile, setImageFile] = useState<File | null>(null);

  const [ownerPhone, setOwnerPhone] = useState('');
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const nextStep = () => {
    setFormError('');
    if (step === 1 && !title.trim()) {
      setFormError('يرجى كتابة عنوان واضح لعقارك أولاً.');
      return;
    }
    if (step === 3 && (!price || Number(price) <= 0)) {
      setFormError('يرجى إدخال السعر المطلوب بشكل واضح (ممنوع السعر عالخاص).');
      return;
    }
    setStep((p) => Math.min(p + 1, 4));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!ownerPhone.trim() || ownerPhone.replace(/\D/g, '').length < 9) {
      setFormError('يرجى إدخال رقم واتساب صحيح حتى نحولك الزبائن الجادين.');
      return;
    }

    setIsSubmitting(true);

    let imageUrl = DEFAULT_IMAGES[listingType] || DEFAULT_IMAGES.sale;
    if (imageFile) {
      try {
        const ext = imageFile.name.split('.').pop() || 'jpg';
        const fileName = `listing-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
        const { error: upErr } = await supabase.storage.from('documents').upload(fileName, imageFile);
        if (!upErr) {
          const { data } = supabase.storage.from('documents').getPublicUrl(fileName);
          if (data?.publicUrl) imageUrl = data.publicUrl;
        }
      } catch {
        // نستخدم الصورة الافتراضية بأمان إذا لم ترفع الصورة
      }
    }

    const distObj = findBasraDistrict(district);
    const lat = distObj.lat + (Math.random() - 0.5) * 0.009;
    const lng = distObj.lng + (Math.random() - 0.5) * 0.009;

    const { error } = await supabase.from('market_listings').insert([
      {
        title: title.trim(),
        description: description.trim() || null,
        city: 'البصرة',
        district,
        listing_type: listingType,
        property_category: propertyCategory,
        condition,
        area_sqm: Number(areaSqm) || null,
        rooms: Number(rooms) || null,
        price: Number(price),
        currency,
        price_period: listingType === 'rent' ? 'monthly' : 'total',
        lat,
        lng,
        image_url: imageUrl,
        owner_phone: ownerPhone.trim(),
        is_vip: false,
        status: 'active',
      },
    ]);

    if (!error) {
      await notifyLead({
        category: '🏠 إعلان عقار جديد نُشر على خريطة البصرة',
        summary: `${title.trim()} | ${district} | ${listingType} | السعر: ${price} ${currency}`,
        extra: `النوع: ${propertyCategory} | الحالة: ${condition} | المساحة: ${areaSqm}م²`,
        phone: ownerPhone.trim(),
      });
    }

    setIsSubmitting(false);
    if (error) {
      setFormError('حدث خطأ مؤقت أثناء النشر، جرب مرة ثانية أو دزّ العقار على الواتساب.');
    } else {
      setIsSuccess(true);
    }
  };

  const waVipPinUrl = `https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent(
    `السلام عليكم عقار مخرج، أضفت عقاري (${title}) في البصرة - ${district} وأريد أفعّل الدبوس الذهبي VIP على الخريطة بـ 25,000 دينار عراقي لمدة 14 يوماً (زين كاش أو تحويل محلي).`
  )}`;

  const waQuickAddUrl = `https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent(
    'السلام عليكم عقار مخرج، أريد أنشر عقاري مجاناً على خريطة البصرة وراح أدزلكم الصور والتفاصيل ببصمة صوتية:'
  )}`;

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 font-sans pb-16 overflow-x-hidden" dir="rtl">
      <Navbar />

      <div className="max-w-2xl mx-auto px-3.5 sm:px-4 pt-6 sm:pt-10">
        <div className="text-center mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-4xl font-black text-slate-900 mb-2">
            أضف عقارك على <span className="text-emerald-600">خريطة البصرة</span> مجاناً
          </h1>
          <p className="text-slate-600 text-xs sm:text-sm font-medium">
            يظهر عقارك فوراً للباحثين والمستأجرين والمشترين بالبصرة بأسعار واضحة بدون كشف رقمك للفضوليين.
          </p>
        </div>

        <div className="bg-white p-5 sm:p-10 rounded-3xl shadow-xl border border-slate-200">
          {!isSuccess && (
            <div className="mb-6 sm:mb-8">
              <div className="grid grid-cols-4 text-center text-[11px] sm:text-xs font-extrabold text-slate-400 mb-2">
                <span className={step >= 1 ? 'text-emerald-600' : ''}>1. الأساسيات</span>
                <span className={step >= 2 ? 'text-emerald-600' : ''}>2. التفاصيل</span>
                <span className={step >= 3 ? 'text-emerald-600' : ''}>3. السعر والصورة</span>
                <span className={step >= 4 ? 'text-emerald-600' : ''}>4. النشر</span>
              </div>
              <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-600 transition-all duration-300"
                  style={{ width: `${(step / 4) * 100}%` }}
                />
              </div>
            </div>
          )}

          {formError && !isSuccess && (
            <div className="mb-4 bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm font-bold px-4 py-3 rounded-xl">
              ⚠️ {formError}
            </div>
          )}

          {isSuccess ? (
            <div className="text-center py-4 space-y-5">
              <div className="text-5xl sm:text-6xl">🎉</div>
              <h2 className="text-xl sm:text-2xl font-black text-emerald-700">
                تم نشر عقارك على خريطة البصرة بنجاح!
              </h2>
              <p className="text-slate-600 text-sm font-medium">
                صار إعلانك هسه ظاهر على الخريطة التفاعلية للباحثين في البصرة.
              </p>

              <div className="bg-gradient-to-br from-amber-50 to-yellow-50 border-2 border-amber-300 p-5 rounded-2xl text-right space-y-3">
                <div className="flex items-center gap-2 font-black text-amber-900 text-base">
                  <span>★</span> ضاعف المشاهدات 5 مرات بدبوس VIP الذهبي!
                </div>
                <p className="text-xs text-slate-700 font-semibold leading-relaxed">
                  ثبّت إعلانك بأعلى قائمة البصرة وبلون ذهبي لامع على الخريطة لمدة 30 يوماً بـ{' '}
                  <strong>25,000 دينار عراقي فقط</strong> لمدة 14 يوماً (زين كاش أو تحويل محلي).
                </p>
                <a
                  href={waVipPinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block text-center bg-slate-900 hover:bg-amber-500 hover:text-slate-950 text-white font-black py-3.5 rounded-xl text-sm transition-all"
                >
                  ★ فعّل الدبوس الذهبي VIP الآن عبر الواتساب
                </a>
              </div>

              {(condition === 'old' || condition === 'skeleton') && (
                <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-2xl text-xs font-bold text-emerald-900">
                  💡 لاحظنا أن عقارك يحتاج ترميم أو إنهاءات —{' '}
                  <Link href="/services" className="underline font-black">
                    احسب تكلفة تجديده وخذ عروض تنافسية مجاناً
                  </Link>
                </div>
              )}

              <Link
                href="/explore"
                className="inline-block w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold px-8 py-3.5 rounded-xl text-sm shadow"
              >
                🗺️ شاهد عقارك على خريطة البصرة الآن
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {step === 1 && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 mb-1.5">عنوان الإعلان</label>
                    <input
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="مثال: شقة مؤثثة حديثة للإيجار في الجزائر"
                      className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-base outline-none focus:border-emerald-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 mb-1.5">نوع العرض</label>
                    <select
                      value={listingType}
                      onChange={(e) => setListingType(e.target.value as 'rent' | 'sale' | 'exit' | 'swap')}
                      className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-base outline-none focus:border-emerald-600"
                    >
                      <option value="rent">🔑 للإيجار الشهري (شقق / بيوت / مهندسين)</option>
                      <option value="sale">🏠 للبيع المباشر (بيوت / شقق / أراضي / تجاري)</option>
                      <option value="exit">⚡ تخارج سريع من أقساط مجمع سكني</option>
                      <option value="swap">🔄 للبيع أو المراوس</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 mb-1.5">المنطقة أو المجمع في البصرة</label>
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

                  <a
                    href={waQuickAddUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block text-center bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-extrabold text-xs py-3 px-3 rounded-xl transition-colors"
                  >
                    🎙️ مستعجل؟ دزّ صور العقار وبصمة صوتية بالواتساب وننشره إلك مجاناً
                  </a>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-extrabold text-slate-700 mb-1.5">نوع العقار</label>
                      <select
                        value={propertyCategory}
                        onChange={(e) => setPropertyCategory(e.target.value)}
                        className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-base outline-none focus:border-emerald-600"
                      >
                        <option>شقة سكنية</option>
                        <option>بيت / دار سكن</option>
                        <option>شقة مؤثثة / استديو</option>
                        <option>قطعة أرض (طابو / زراعي)</option>
                        <option>بناية أو محل تجاري</option>
                        <option>مشتمل / فيلا</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-extrabold text-slate-700 mb-1.5">حالة العقار</label>
                      <select
                        value={condition}
                        onChange={(e) => setCondition(e.target.value as 'skeleton' | 'old' | 'normal' | 'finished' | 'vip')}
                        className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-base outline-none focus:border-emerald-600"
                      >
                        <option value="vip">VIP فاخر ومؤثث بالكامل</option>
                        <option value="finished">إنهاءات حديثة وجاهز للسكن</option>
                        <option value="normal">جيد / نظيف</option>
                        <option value="old">قديم يحتاج ترميم وتجديد</option>
                        <option value="skeleton">على الهيكل (بناء جديد)</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-extrabold text-slate-700 mb-1.5">المساحة (م²)</label>
                      <input
                        type="number"
                        inputMode="numeric"
                        value={areaSqm}
                        onChange={(e) => setAreaSqm(e.target.value)}
                        className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-base outline-none focus:border-emerald-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-extrabold text-slate-700 mb-1.5">عدد الغرف</label>
                      <input
                        type="number"
                        inputMode="numeric"
                        value={rooms}
                        onChange={(e) => setRooms(e.target.value)}
                        className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-base outline-none focus:border-emerald-600"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 mb-1.5">وصف مختصر</label>
                    <textarea
                      rows={3}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="اذكر أبرز الميزات: نوع السند (طابو صرف/زراعي)، الطابق، القرب من الشارع العام، الأثاث..."
                      className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-medium text-base outline-none focus:border-emerald-600"
                    />
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                        {listingType === 'rent' ? 'الإيجار الشهري المطلوب' : 'السعر المطلوب'}
                      </label>
                      <input
                        type="number"
                        inputMode="numeric"
                        required
                        min="1"
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                        placeholder={
                          currency === 'USD'
                            ? listingType === 'rent'
                              ? 'مثال: 600'
                              : 'مثال: 120000'
                            : listingType === 'rent'
                            ? 'مثال: 750000'
                            : 'مثال: 180 (مليون)'
                        }
                        className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-base outline-none focus:border-emerald-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-extrabold text-slate-700 mb-1.5">العملة</label>
                      <select
                        value={currency}
                        onChange={(e) => setCurrency(e.target.value as 'USD' | 'IQD')}
                        className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-base outline-none focus:border-emerald-600"
                      >
                        <option value="IQD">
                          {listingType === 'rent'
                            ? 'دينار عراقي (مثال: 750000)'
                            : 'مليون دينار عراقي (مثال: 180)'}
                        </option>
                        <option value="USD">دولار أمريكي ($)</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 mb-1.5">صورة العقار (اختياري)</label>
                    <div className="relative border-2 border-dashed border-slate-300 rounded-xl p-5 text-center hover:bg-slate-50">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      />
                      <span className="text-xs sm:text-sm font-bold text-slate-600">
                        {imageFile ? `✓ ${imageFile.name}` : '📷 اضغط لاختيار صورة واضحة للعقار'}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {step === 4 && (
                <div className="space-y-4">
                  <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-xl text-xs text-emerald-900 font-bold leading-relaxed">
                    🛡️ رقمك محفوظ بسرية وما يُنشر للعامة؛ نفلتر الجادين أولاً قبل ما نحولهم إلك.
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 mb-1.5">رقم الواتساب للتواصل</label>
                    <input
                      type="tel"
                      inputMode="tel"
                      required
                      dir="ltr"
                      value={ownerPhone}
                      onChange={(e) => setOwnerPhone(e.target.value)}
                      placeholder="077xxxxxxxx"
                      className="w-full p-4 rounded-xl bg-slate-50 border-2 border-slate-200 focus:border-emerald-600 font-bold text-center text-base outline-none"
                    />
                  </div>
                </div>
              )}

              <div className="flex justify-between items-center pt-5 border-t border-slate-100">
                {step > 1 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setFormError('');
                      setStep((p) => p - 1);
                    }}
                    className="text-slate-600 font-bold text-sm px-5 py-3"
                  >
                    رجوع
                  </button>
                ) : (
                  <div />
                )}

                {step < 4 ? (
                  <button
                    type="button"
                    onClick={nextStep}
                    className="bg-slate-900 hover:bg-emerald-600 text-white font-extrabold text-sm px-8 py-3.5 rounded-xl transition-colors"
                  >
                    التالي ←
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-400 text-white font-extrabold text-sm px-8 py-3.5 rounded-xl shadow-lg transition-all"
                  >
                    {isSubmitting ? 'جاري النشر...' : 'انشر عقارك على الخريطة مجاناً 🚀'}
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