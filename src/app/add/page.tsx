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
  const [currency, setCurrency] = useState<'USD' | 'IQD'>('USD');
  const [imageFile, setImageFile] = useState<File | null>(null);

  const [ownerPhone, setOwnerPhone] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const nextStep = () => {
    if (step === 1 && !title.trim()) return alert('يرجى كتابة عنوان واضح للإعلان.');
    if (step === 3 && (!price || Number(price) <= 0)) return alert('يرجى إدخال السعر بشكل صحيح.');
    setStep((p) => Math.min(p + 1, 4));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ownerPhone.trim()) return alert('رقم الواتساب مطلوب للتواصل معك.');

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
    // إزاحة بسيطة حول إحداثيات الحي حتى لا تتراكب الدبابيس فوق بعضها على الخريطة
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
        extra: `الحالة: ${condition} | المساحة: ${areaSqm}م²`,
        phone: ownerPhone.trim(),
      });
    }

    setIsSubmitting(false);
    if (error) {
      alert('حدث خطأ أثناء النشر، يرجى المحاولة مجدداً.');
    } else {
      setIsSuccess(true);
    }
  };

  const waVipPinUrl = `https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent(
    `مرحباً عقار مخرج، أضفت عقاري (${title}) في البصرة - ${district} وأريد ترقيته إلى دبوس ذهبي VIP على الخريطة عبر زين كاش.`
  )}`;

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 font-sans pb-16" dir="rtl">
      <Navbar />

      <div className="max-w-2xl mx-auto px-4 pt-10">
        <div className="text-center mb-8">
          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 mb-2">
            أضف عقارك على <span className="text-emerald-600">خريطة البصرة</span> مجاناً
          </h1>
          <p className="text-slate-600 text-sm font-medium">
            يظهر عقارك فوراً للمستأجرين والمستثمرين الباحثين في البصرة بدون كشف رقمك للفضوليين.
          </p>
        </div>

        <div className="bg-white p-6 sm:p-10 rounded-3xl shadow-xl border border-slate-200">
          {!isSuccess && (
            <div className="mb-8">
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

          {isSuccess ? (
            <div className="text-center py-4 space-y-5">
              <div className="text-6xl">🎉</div>
              <h2 className="text-2xl font-black text-emerald-700">تم نشر عقارك على خريطة البصرة بنجاح!</h2>
              <p className="text-slate-600 text-sm font-medium">
                أصبح إعلانك الآن مرئياً على الخريطة التفاعلية لآلاف الباحثين في البصرة.
              </p>

              {/* قمع الترقية الفورية (أسلوب صاحبندان - دفع مسبق بزين كاش) */}
              <div className="bg-gradient-to-br from-amber-50 to-yellow-50 border-2 border-amber-300 p-5 rounded-2xl text-right space-y-3">
                <div className="flex items-center gap-2 font-black text-amber-900 text-base">
                  <span>★</span> ضاعف المشاهدات 5 مرات بدبوس VIP الذهبي!
                </div>
                <p className="text-xs text-slate-700 font-semibold leading-relaxed">
                  ثبّت إعلانك في أعلى قائمة البصرة بلون ذهبي بارز على الخريطة لمدة 30 يوماً مقابل <strong>20,000 دينار عراقي فقط</strong> عبر زين كاش.
                </p>
                <a
                  href={waVipPinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block text-center bg-slate-900 hover:bg-amber-500 hover:text-slate-950 text-white font-black py-3 rounded-xl text-sm transition-all"
                >
                  ★ فعّل التمييز الذهبي VIP الآن عبر الواتساب
                </a>
              </div>

              {(condition === 'old' || condition === 'skeleton') && (
                <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-2xl text-xs font-bold text-emerald-900">
                  💡 لاحظنا أن عقارك يحتاج تجديداً أو إكساء —{' '}
                  <Link href="/services" className="underline font-black">
                    احسب تكلفة تجديده لرفع سعره الآن
                  </Link>
                </div>
              )}

              <Link
                href="/explore"
                className="inline-block bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold px-8 py-3.5 rounded-xl text-sm shadow"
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
                      placeholder="مثال: شقة مفروشة حديثة للإيجار قرب الجزائر"
                      className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 mb-1.5">نوع العرض</label>
                    <select
                      value={listingType}
                      onChange={(e) => setListingType(e.target.value as 'rent' | 'sale' | 'exit' | 'swap')}
                      className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-sm"
                    >
                      <option value="rent">🔑 للإيجار الشهري (شقق / مهندسين / عوائل)</option>
                      <option value="sale">🏠 للبيع المباشر</option>
                      <option value="exit">⚡ تخارج سريع من أقساط مجمع</option>
                      <option value="swap">🔄 للبيع أو المراوس</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 mb-1.5">المنطقة أو المجمع في البصرة</label>
                    <select
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-sm"
                    >
                      {BASRA_DISTRICTS.map((d) => (
                        <option key={d.name} value={d.name}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-extrabold text-slate-700 mb-1.5">نوع العقار</label>
                      <select
                        value={propertyCategory}
                        onChange={(e) => setPropertyCategory(e.target.value)}
                        className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-sm"
                      >
                        <option>شقة سكنية</option>
                        <option>بيت / منزل</option>
                        <option>استديو مفروش</option>
                        <option>فيلا</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-extrabold text-slate-700 mb-1.5">حالة العقار</label>
                      <select
                        value={condition}
                        onChange={(e) => setCondition(e.target.value as 'skeleton' | 'old' | 'normal' | 'finished' | 'vip')}
                        className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-sm"
                      >
                        <option value="vip">VIP فاخر ومؤثث</option>
                        <option value="finished">مكسي حديث وجاهز</option>
                        <option value="normal">جيد / عادي</option>
                        <option value="old">قديم يحتاج تجديد</option>
                        <option value="skeleton">على الهيكل</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-extrabold text-slate-700 mb-1.5">المساحة (م²)</label>
                      <input
                        type="number"
                        value={areaSqm}
                        onChange={(e) => setAreaSqm(e.target.value)}
                        className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-extrabold text-slate-700 mb-1.5">عدد الغرف</label>
                      <input
                        type="number"
                        value={rooms}
                        onChange={(e) => setRooms(e.target.value)}
                        className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 mb-1.5">وصف مختصر</label>
                    <textarea
                      rows={3}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="اذكر أبرز الميزات: الأثاث، الطابق، القرب من الشارع العام، نوع السند..."
                      className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-medium text-sm"
                    />
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                        {listingType === 'rent' ? 'الإيجار الشهري المطلوب' : 'السعر المطلوب'}
                      </label>
                      <input
                        type="number"
                        required
                        min="1"
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                        placeholder={currency === 'USD' ? 'مثال: 600' : 'مثال: 180 (مليون)'}
                        className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-extrabold text-slate-700 mb-1.5">العملة</label>
                      <select
                        value={currency}
                        onChange={(e) => setCurrency(e.target.value as 'USD' | 'IQD')}
                        className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-sm"
                      >
                        <option value="USD">دولار أمريكي ($)</option>
                        <option value="IQD">مليون دينار عراقي (للبيع)</option>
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
                      <span className="text-xs font-bold text-slate-600">
                        {imageFile ? `✓ ${imageFile.name}` : '📷 اضغط لرفع صورة واضحة للعقار'}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {step === 4 && (
                <div className="space-y-4">
                  <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-xl text-xs text-emerald-900 font-bold leading-relaxed">
                    🛡️ رقمك محفوظ بسرية ولا يُنشر للعامة؛ نقوم بفلترة الجادّين أولاً عبر نظامنا قبل ربطهم بك.
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 mb-1.5">رقم الواتساب للتواصل</label>
                    <input
                      type="tel"
                      required
                      dir="ltr"
                      value={ownerPhone}
                      onChange={(e) => setOwnerPhone(e.target.value)}
                      placeholder="+964 77..."
                      className="w-full p-4 rounded-xl bg-slate-50 border-2 border-slate-200 focus:border-emerald-600 font-bold text-center text-lg outline-none"
                    />
                  </div>
                </div>
              )}

              <div className="flex justify-between items-center pt-5 border-t border-slate-100">
                {step > 1 ? (
                  <button
                    type="button"
                    onClick={() => setStep((p) => p - 1)}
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
                    className="bg-slate-900 hover:bg-emerald-600 text-white font-extrabold text-sm px-8 py-3 rounded-xl transition-colors"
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