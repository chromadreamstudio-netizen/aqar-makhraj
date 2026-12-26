'use client';

import { useState } from 'react';
import Link from 'next/link';
import Navbar from '../../components/Navbar';
import { supabase } from '../../lib/supabase';
import {
  ADMIN_WHATSAPP,
  findBasraDistrict,
  notifyLead,
} from '../../lib/basraData';

const DEFAULT_IMAGES: Record<string, string> = {
  rent: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80',
  sale: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80',
  exit: 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=800&q=80',
  swap: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=800&q=80',
};

const ADD_DISTRICT_GROUPS: { label: string; items: string[] }[] = [
  {
    label: '🏗️ المجمعات السكنية بالبصرة',
    items: [
      'مجمع الأمل السكني',
      'مجمع النرجس السكني',
      'مجمع السندباد السكني',
      'مجمع الجوهرة السكني',
      'مجمع الرفاه السكني',
      'مجمع الفرح السكني',
      'مجمع شط العرب السكني',
      'مجمع ضفاف البصرة',
      'مجمع عين البصرة',
      'مجمع أفق البصرة',
      'مجمع الفردوس السكني',
      'مجمع بوابة البصرة',
      'مجمع النخيل السكني',
    ],
  },
  {
    label: '📍 شط العرب والتنومة',
    items: [
      'شط العرب - الأكوات الثالثة',
      'شط العرب - الأكوات الثانية',
      'شط العرب - الأكوات الأولى',
      'شط العرب - حي الموظفين',
      'شط العرب - الفيحاء',
      'شط العرب - باب الهوى',
      'شط العرب - الصالحية',
      'شط العرب - العجيراوية الشمالية',
      'شط العرب - مقاطعة الأساتذة',
      'شط العرب - حي النور',
      'شط العرب - الكرمة (كرمة علي)',
      'التنومة',
    ],
  },
  {
    label: '📍 مركز البصرة',
    items: [
      'الجزائر',
      'العشار',
      'الطويسة',
      'البراضعية',
      'الحكيمية',
      'دور الضباط',
      'بريهة',
      'الجمعيات',
      'الجبيلة',
      'الجنينة',
      'المشراق',
      'التحسينية',
      'العباسية',
      'مناوي لجم',
      'مناوي باشا',
      'الأندلس',
      'الجمهورية',
      'الأصمعي القديم',
      'الأصمعي الجديد',
      'حي الحسين',
      'الحيانية',
      'خمسة ميل',
      'الفنجانية (المعقل)',
      'المعقل',
      'الأبلّة',
      'النجيبية',
      'الأمن الداخلي',
      'حي المهندسين',
      'حي الخضراء',
      'حي الخليج',
      'حي القضاء',
      'حي الكفاءات',
      'حي الجامعة',
      'حي النرجس',
      'توزيع الصحة',
    ],
  },
  {
    label: '📍 القبلة وأبو الخصيب والزبير والمناطق الأخرى',
    items: [
      'القبلة - حي بغداد',
      'الطوبة والنخيلة',
      'القبلة',
      'أبو الخصيب - كوت الحجاج',
      'أبو الخصيب - حمدان',
      'أبو الخصيب - مهيجران',
      'أبو الخصيب - نهر خوز',
      'أبو الخصيب - الفيروزية',
      'أبو الخصيب - السيمر',
      'أبو الخصيب - جيكور',
      'أبو الخصيب',
      'الزبير - المربد القديم',
      'الزبير - المربد الجديد',
      'الزبير - الدريهمية',
      'الزبير - الشعيبة',
      'خور الزبير',
      'الزبير',
      'الهارثة',
      'القرنة',
      'الدير',
      'المدينة',
      'أم قصر',
      'سفوان',
      'الفاو',
    ],
  },
];

const EXACT_COORDS: Record<string, [number, number]> = {
  'مجمع الأمل السكني': [30.483, 47.81],
  'مجمع النرجس السكني': [30.485, 47.848],
  'مجمع السندباد السكني': [30.474, 47.855],
  'مجمع الجوهرة السكني': [30.528, 47.835],
  'مجمع الرفاه السكني': [30.515, 47.858],
  'مجمع الفرح السكني': [30.53, 47.874],
  'مجمع شط العرب السكني': [30.522, 47.876],
  'مجمع ضفاف البصرة': [30.512, 47.848],
  'مجمع عين البصرة': [30.514, 47.852],
  'مجمع أفق البصرة': [30.495, 47.855],
  'مجمع الفردوس السكني': [30.502, 47.86],
  'مجمع بوابة البصرة': [30.47, 47.825],
  'مجمع النخيل السكني': [30.465, 47.86],
  'شط العرب - الأكوات الثالثة': [30.536, 47.893],
  'شط العرب - الأكوات الثانية': [30.532, 47.885],
  'شط العرب - الأكوات الأولى': [30.528, 47.878],
  'شط العرب - حي الموظفين': [30.518, 47.88],
  'شط العرب - الفيحاء': [30.526, 47.895],
  'شط العرب - باب الهوى': [30.512, 47.872],
  'شط العرب - الصالحية': [30.498, 47.868],
  'شط العرب - العجيراوية الشمالية': [30.562, 47.865],
  'شط العرب - مقاطعة الأساتذة': [30.52, 47.89],
  'شط العرب - حي النور': [30.51, 47.885],
  'شط العرب - الكرمة (كرمة علي)': [30.585, 47.78],
  'التنومة': [30.524, 47.868],
  'الجزائر': [30.511, 47.826],
  'العشار': [30.5085, 47.835],
  'الطويسة': [30.5015, 47.823],
  'البراضعية': [30.494, 47.844],
  'الحكيمية': [30.525, 47.814],
  'دور الضباط': [30.528, 47.818],
  'بريهة': [30.517, 47.832],
  'الجمعيات': [30.516, 47.8],
  'الجبيلة': [30.534, 47.813],
  'الجنينة': [30.543, 47.806],
  'المشراق': [30.513, 47.819],
  'التحسينية': [30.506, 47.816],
  'العباسية': [30.509, 47.822],
  'مناوي لجم': [30.491, 47.832],
  'مناوي باشا': [30.498, 47.838],
  'الأندلس': [30.519, 47.812],
  'الجمهورية': [30.514, 47.795],
  'الأصمعي القديم': [30.523, 47.793],
  'الأصمعي الجديد': [30.528, 47.786],
  'حي الحسين': [30.505, 47.775],
  'الحيانية': [30.509, 47.782],
  'خمسة ميل': [30.547, 47.778],
  'الفنجانية (المعقل)': [30.558, 47.788],
  'المعقل': [30.556, 47.794],
  'الأبلّة': [30.518, 47.839],
  'النجيبية': [30.568, 47.785],
  'الأمن الداخلي': [30.492, 47.798],
  'حي المهندسين': [30.478, 47.798],
  'حي الخضراء': [30.489, 47.79],
  'حي الخليج': [30.482, 47.805],
  'حي القضاء': [30.485, 47.818],
  'حي الكفاءات': [30.495, 47.795],
  'حي الجامعة': [30.497, 47.808],
  'حي النرجس': [30.486, 47.844],
  'توزيع الصحة': [30.474, 47.792],
  'القبلة - حي بغداد': [30.462, 47.778],
  'الطوبة والنخيلة': [30.535, 47.745],
  'القبلة': [30.468, 47.786],
  'أبو الخصيب - كوت الحجاج': [30.468, 47.872],
  'أبو الخصيب - حمدان': [30.459, 47.895],
  'أبو الخصيب - مهيجران': [30.453, 47.908],
  'أبو الخصيب - نهر خوز': [30.446, 47.94],
  'أبو الخصيب - الفيروزية': [30.462, 47.884],
  'أبو الخصيب - السيمر': [30.447, 47.915],
  'أبو الخصيب - جيكور': [30.435, 47.955],
  'أبو الخصيب': [30.443, 47.925],
  'الزبير - المربد القديم': [30.398, 47.71],
  'الزبير - المربد الجديد': [30.404, 47.718],
  'الزبير - الدريهمية': [30.38, 47.69],
  'الزبير - الشعيبة': [30.425, 47.67],
  'خور الزبير': [30.205, 47.88],
  'الزبير': [30.389, 47.702],
  'الهارثة': [30.655, 47.752],
  'القرنة': [31.015, 47.435],
  'الدير': [30.805, 47.575],
  'المدينة': [30.96, 47.27],
  'أم قصر': [30.036, 47.919],
  'سفوان': [30.11, 47.715],
  'الفاو': [29.974, 48.473],
};

type AdvertiserRole = 'مالك مباشر' | 'مكتب عقار' | 'إدارة مجمع سكني';

export default function AddPropertyPage() {
  const [step, setStep] = useState(1);

  const [advertiserRole, setAdvertiserRole] = useState<AdvertiserRole>('مالك مباشر');
  const [title, setTitle] = useState('');
  const [listingType, setListingType] = useState<'rent' | 'sale' | 'exit' | 'swap'>('sale');
  const [district, setDistrict] = useState('القبلة - حي بغداد');
  const [nearestLandmark, setNearestLandmark] = useState('');
  const [confirmPropertyLocation, setConfirmPropertyLocation] = useState(false);

  const [propertyCategory, setPropertyCategory] = useState('بيت / دار سكن');
  const [condition, setCondition] = useState<'skeleton' | 'old' | 'normal' | 'finished' | 'vip'>('finished');
  const [areaSqm, setAreaSqm] = useState('150');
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
    if (step === 1) {
      if (!title.trim()) {
        setFormError('يرجى كتابة عنوان واضح لعقارك أولاً.');
        return;
      }
      if (!confirmPropertyLocation) {
        setFormError(
          'تنبيه إلزامي: يرجى التأشير على مربع التأكيد بأن المنطقة المختارة هي موقع القطعة أو الدار المعروضة نفسها، وليس موقع سكنك الحالي.'
        );
        return;
      }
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
    if (!confirmPropertyLocation) {
      setStep(1);
      setFormError('يرجى تأكيد أن الموقع المحدد هو موقع العقار/القطعة الفعلي وليس موقعك الشخصي.');
      return;
    }
    if (!ownerPhone.trim() || ownerPhone.replace(/\D/g, '').length < 9) {
      setFormError('يرجى إدخال رقم واتساب عراقي صحيح حتى ينسّق وياك فريقنا الميداني المشترين الجادين.');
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

    const exact = EXACT_COORDS[district];
    const fallbackDist = findBasraDistrict(district);
    const baseLat = exact ? exact[0] : fallbackDist.lat;
    const baseLng = exact ? exact[1] : fallbackDist.lng;
    const lat = baseLat + (Math.random() - 0.5) * 0.004;
    const lng = baseLng + (Math.random() - 0.5) * 0.004;

    const cleanDesc = [
      description.trim(),
      nearestLandmark.trim() ? `أقرب نقطة دالة للعقار: ${nearestLandmark.trim()}` : '',
      `صفة المُعلن: ${advertiserRole}`,
    ]
      .filter(Boolean)
      .join(' | ');

    const { error } = await supabase.from('market_listings').insert([
      {
        title: title.trim(),
        description: cleanDesc || null,
        city: 'البصرة',
        governorate: 'البصرة',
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
        category: `🏠 عرض جديد (${advertiserRole}) على خريطة البصرة`,
        summary: `${title.trim()} | موقع العقار الفعلي: ${district} | ${listingType} | السعر: ${price} ${currency}`,
        extra: `الصفة: ${advertiserRole} | أقرب نقطة دالة: ${nearestLandmark.trim() || 'غير محددة'} | النوع: ${propertyCategory} | المساحة: ${areaSqm}م²`,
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

  const waMatchUrl = `https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent(
    `السلام عليكم فريق عقار مخرج بالبصرة، نشرت للتو عرضي (${advertiserRole}): ${title} وموقع العقار الفعلي في (${district})${
      nearestLandmark.trim() ? ` قرب (${nearestLandmark.trim()})` : ''
    } بسعر ${price} ${currency === 'USD' ? 'دولار' : listingType === 'rent' ? 'دينار/شهر' : 'مليون د.ع'}. أرجو ربطه بأي مشترين جادين متوفرين حالياً.`
  )}`;

  const waQuickAddUrl = `https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent(
    'السلام عليكم عقار مخرج بالبصرة، أريد أنشر عقاري مجاناً (3 أشهر بدون رسوم) على خريطة أحياء البصرة، وسأرسل لكم اسم الحي الصغير وموقع القطعة/الدار الفعلي مع الصور:'
  )}`;

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 font-sans pb-16 overflow-x-hidden" dir="rtl">
      <Navbar />

      <div className="max-w-2xl mx-auto px-3.5 sm:px-4 pt-6 sm:pt-10">
        <div className="text-center mb-6 sm:mb-8">
          <span className="inline-block bg-emerald-100 text-emerald-800 text-xs font-black px-3 py-1 rounded-full mb-3">
            نشر مجاني 100% لمدة 3 أشهر • بدون أي رسوم مقدمة
          </span>
          <h1 className="text-2xl sm:text-4xl font-black text-slate-900 mb-2">
            أضف عقارك على <span className="text-emerald-600">خريطة أحياء البصرة</span> مجاناً
          </h1>
          <p className="text-slate-600 text-xs sm:text-sm font-medium">
            يظهر عقارك فوراً داخل حيّه الصغير أو مجمعه السكني بأسعار واضحة، وفريقنا الميداني بالبصرة يطابقه مع المشترين الجادين بدون كشف رقمك للفضوليين.
          </p>
        </div>

        <div className="bg-white p-5 sm:p-10 rounded-3xl shadow-xl border border-slate-200">
          {!isSuccess && (
            <div className="mb-6 sm:mb-8">
              <div className="grid grid-cols-4 text-center text-[11px] sm:text-xs font-extrabold text-slate-400 mb-2">
                <span className={step >= 1 ? 'text-emerald-600' : ''}>1. موقع العقار</span>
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
                تم نشر عقارك على خريطة ({district}) بنجاح!
              </h2>
              <p className="text-slate-600 text-sm font-medium">
                صار إعلانك هسه ظاهر مجاناً على خريطة أحياء البصرة لمدة 3 أشهر بدون أي رسوم مقدمة.
              </p>

              <div className="bg-gradient-to-br from-emerald-50 to-slate-50 border-2 border-emerald-300 p-5 rounded-2xl text-right space-y-3">
                <div className="flex items-center gap-2 font-black text-emerald-950 text-base">
                  <span>🎯</span> الخطوة الأسرع لإغلاق الصفقة (مجاناً):
                </div>
                <p className="text-xs text-slate-700 font-semibold leading-relaxed">
                  أرسل باقي الصور أو موقع <strong>القطعة/الدار نفسها</strong> عبر واتساب البصرة الآن
                  حتى يقوم مدير عملياتنا الميداني بمطابقة عقارك فوراً مع طلبات المشترين المفتوحة في{' '}
                  <strong>({district})</strong>.
                </p>
                <a
                  href={waMatchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block text-center bg-slate-900 hover:bg-emerald-600 text-white font-black py-3.5 rounded-xl text-sm transition-all"
                >
                  💬 مطابقة العقار مع مشتري ({district}) عبر الواتساب
                </a>
              </div>

              {(condition === 'old' || condition === 'skeleton') && (
                <div className="bg-amber-50 border border-amber-200 p-4 rounded-2xl text-xs font-bold text-amber-950">
                  💡 لاحظنا أن عقارك يحتاج ترميم أو إنهاءات —{' '}
                  <Link href="/services" className="underline font-black">
                    احسب تكلفة تجديده مجاناً لرفع سعره
                  </Link>
                </div>
              )}

              <Link
                href={`/explore?district=${encodeURIComponent(district)}`}
                className="inline-block w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold px-8 py-3.5 rounded-xl text-sm shadow"
              >
                🗺️ شاهد عقارك على خريطة ({district}) الآن
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {step === 1 && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                      صفة المُعلن
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(['مالك مباشر', 'مكتب عقار', 'إدارة مجمع سكني'] as AdvertiserRole[]).map(
                        (role) => (
                          <button
                            key={role}
                            type="button"
                            onClick={() => setAdvertiserRole(role)}
                            className={`py-2.5 px-2 rounded-xl text-xs font-extrabold border transition ${
                              advertiserRole === role
                                ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-emerald-400'
                            }`}
                          >
                            {role}
                          </button>
                        )
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                      عنوان الإعلان
                    </label>
                    <input
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="مثال: قطعة أرض 250م طابو صرف في الأكوات الثالثة"
                      className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-base outline-none focus:border-emerald-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                      نوع العرض
                    </label>
                    <select
                      value={listingType}
                      onChange={(e) => setListingType(e.target.value as 'rent' | 'sale' | 'exit' | 'swap')}
                      className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-base outline-none focus:border-emerald-600"
                    >
                      <option value="sale">🏠 للبيع المباشر (بيوت / شقق / أراضي / تجاري)</option>
                      <option value="rent">🔑 للإيجار الشهري (شقق / بيوت / مهندسين)</option>
                      <option value="exit">⚡ تنازل وتخارج من أقساط مجمع سكني</option>
                      <option value="swap">🔄 للبيع أو المراوس (المقايضة)</option>
                    </select>
                  </div>

                  {/* تنبيه إلزامي مهم: تثبيت موقع العقار الفعلي لا موقع سكن البائع */}
                  <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-3.5 space-y-2.5">
                    <div className="flex items-start gap-2 text-amber-950">
                      <span className="text-lg shrink-0">📍</span>
                      <div className="text-xs leading-relaxed">
                        <div className="font-black text-sm mb-0.5">
                          تنبيه مهم قبل تثبيت الموقع على الخريطة:
                        </div>
                        <p className="font-semibold">
                          يرجى اختيار <strong>موقع القطعة أو الدار المعروضة للبيع/الإيجار نفسها</strong>،{' '}
                          <span className="underline">وليس موقع سكنك الحالي أو المكان الذي تجلس فيه الآن</span> — حتى يظهر دبوس عقارك في مكانه الصحيح أمام المشترين.
                        </p>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-extrabold text-slate-800 mb-1.5">
                        الحي الصغير أو المجمع الذي يقع فيه العقار فعلياً
                      </label>
                      <select
                        value={district}
                        onChange={(e) => setDistrict(e.target.value)}
                        className="w-full p-3.5 rounded-xl bg-white border border-amber-300 font-bold text-base outline-none focus:border-emerald-600"
                      >
                        {ADD_DISTRICT_GROUPS.map((grp) => (
                          <optgroup key={grp.label} label={grp.label}>
                            {grp.items.map((areaName) => (
                              <option key={areaName} value={areaName}>
                                {areaName}
                              </option>
                            ))}
                          </optgroup>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-extrabold text-slate-800 mb-1.5">
                        أقرب نقطة دالة لموقع العقار / القطعة (اختياري)
                      </label>
                      <input
                        type="text"
                        value={nearestLandmark}
                        onChange={(e) => setNearestLandmark(e.target.value)}
                        placeholder="مثال: قرب مدرسة كذا، أو مقابل مجمع السندباد، أو شارع 30..."
                        className="w-full p-3 rounded-xl bg-white border border-amber-200 font-semibold text-sm outline-none focus:border-emerald-600"
                      />
                    </div>

                    <label className="flex items-start gap-2.5 pt-1 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={confirmPropertyLocation}
                        onChange={(e) => {
                          setConfirmPropertyLocation(e.target.checked);
                          if (e.target.checked) setFormError('');
                        }}
                        className="mt-0.5 w-5 h-5 accent-emerald-600 shrink-0"
                      />
                      <span className="text-xs font-black text-slate-900 leading-snug">
                        أؤكد أن الحي المختار أعلاه هو{' '}
                        <span className="text-emerald-700">موقع القطعة أو الدار المعروضة نفسها</span>{' '}
                        وليس موقعي الشخصي أو مكان تواجدي الحالي.
                      </span>
                    </label>
                  </div>

                  <a
                    href={waQuickAddUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block text-center bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-extrabold text-xs py-3 px-3 rounded-xl transition-colors"
                  >
                    🎙️ مستعجل أو عندك عدة عروض؟ دزّها بالواتساب وننشرها إلك مجاناً 3 أشهر
                  </a>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                        نوع العقار
                      </label>
                      <select
                        value={propertyCategory}
                        onChange={(e) => setPropertyCategory(e.target.value)}
                        className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-base outline-none focus:border-emerald-600"
                      >
                        <option>بيت / دار سكن</option>
                        <option>قطعة أرض (طابو صرف / زراعي)</option>
                        <option>شقة سكنية (مجمع / عمارة)</option>
                        <option>شقة مؤثثة / استديو</option>
                        <option>بناية أو محل تجاري</option>
                        <option>مشتمل / فيلا</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                        حالة العقار
                      </label>
                      <select
                        value={condition}
                        onChange={(e) =>
                          setCondition(e.target.value as 'skeleton' | 'old' | 'normal' | 'finished' | 'vip')
                        }
                        className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-base outline-none focus:border-emerald-600"
                      >
                        <option value="finished">إنهاءات حديثة وجاهز للسكن</option>
                        <option value="vip">درجة أولى ومؤثث بالكامل</option>
                        <option value="normal">جيد / نظيف (أو أرض جاهزة)</option>
                        <option value="old">قديم يحتاج ترميم وتجديد</option>
                        <option value="skeleton">على الهيكل (بناء جديد)</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                        المساحة (م²)
                      </label>
                      <input
                        type="number"
                        inputMode="numeric"
                        value={areaSqm}
                        onChange={(e) => setAreaSqm(e.target.value)}
                        className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-base outline-none focus:border-emerald-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                        عدد الغرف (0 للأراضي)
                      </label>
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
                    <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                      وصف مختصر وتفاصيل السند
                    </label>
                    <textarea
                      rows={3}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="اذكر نوع السند (طابو صرف / زراعي / وقف)، الواجهة والشارع، الخدمات، أو تفاصيل الأقساط..."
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
                      <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                        العملة
                      </label>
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
                    <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                      صورة العقار (اختياري)
                    </label>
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
                    🛡️ رقمك محفوظ بسرية ولا يُنشر للفضوليين؛ فريقنا الميداني بالبصرة يفلتر المشترين الجادين أولاً قبل التنسيق للمعاينة. النشر مجاني 100% لمدة 3 أشهر.
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                      رقم الواتساب العراقي للتواصل
                    </label>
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