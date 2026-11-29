'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import Navbar from '../components/Navbar';
import { supabase } from '../lib/supabase';
import { ADMIN_WHATSAPP, notifyLead } from '../lib/basraData';

interface FeaturedRental {
  id: string;
  title: string;
  district: string;
  area_sqm: number | null;
  rooms: number | null;
  price: number;
  currency: 'USD' | 'IQD';
  price_period: string | null;
  image_url: string | null;
  is_vip: boolean;
  condition: string;
}

const FALLBACK_RENT_IMG =
  'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80';

function formatRentPrice(item: FeaturedRental) {
  if (item.currency === 'USD') {
    return `$${Number(item.price).toLocaleString()} / شهرياً`;
  }
  const n = Number(item.price);
  return n < 10000 ? `${n.toLocaleString()} مليون د.ع / شهرياً` : `${n.toLocaleString()} د.ع / شهرياً`;
}

export default function Home() {
  // أحدث شقق الإيجار في البصرة مباشرة على الواجهة الرئيسية (أسلوب صاحبندان)
  const [featuredRentals, setFeaturedRentals] = useState<FeaturedRental[]>([]);

  // نافذة التنازل السريع عن شقق الأقساط
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [originalPrice, setOriginalPrice] = useState<string>('150');
  const [paidAmount, setPaidAmount] = useState<string>('40');
  const [exitMode, setExitMode] = useState<'instant' | 'fast_profit'>('instant');
  const [desiredProfit, setDesiredProfit] = useState<string>('10');
  const [financingType, setFinancingType] = useState<'developer' | 'bank'>('developer');
  const [phone, setPhone] = useState('');
  const [compound, setCompound] = useState('');
  const [isExpat, setIsExpat] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  useEffect(() => {
    const loadRentals = async () => {
      const { data } = await supabase
        .from('market_listings')
        .select('id,title,district,area_sqm,rooms,price,currency,price_period,image_url,is_vip,condition')
        .eq('status', 'active')
        .eq('listing_type', 'rent')
        .order('is_vip', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(4);

      if (data) setFeaturedRentals(data as FeaturedRental[]);
    };
    loadRentals();
  }, []);

  const numOriginal = parseFloat(originalPrice) || 0;
  const numPaid = parseFloat(paidAmount) || 0;
  const numProfit = exitMode === 'fast_profit' ? parseFloat(desiredProfit) || 0 : 0;
  const cancellationPenalty = +(numOriginal * 0.15).toFixed(1);
  const sellerCashReturn = +(numPaid + numProfit).toFixed(1);
  const remainingInstallments = Math.max(0, +(numOriginal - numPaid).toFixed(1));

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) setFile(e.target.files[0]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    let uploadedFileUrl = null;

    if (file) {
      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
      const { error: uploadError } = await supabase.storage.from('documents').upload(fileName, file);
      if (!uploadError) {
        const { data: publicUrlData } = supabase.storage.from('documents').getPublicUrl(fileName);
        uploadedFileUrl = publicUrlData.publicUrl;
      }
    }

    const financingLabel = financingType === 'developer' ? 'أقساط شركة المجمع' : 'قرض عقاري / مصرفي';
    const exitLabel = exitMode === 'instant' ? 'تنازل بنفس سعر الشركة (بدون زيادة)' : 'بيع سريع أقل من سعر الشركة اليوم';
    const compoundWithDetails = `${compound} (${financingLabel} - ${exitLabel})`;

    const { error } = await supabase.from('leads').insert([
      {
        phone_number: phone,
        compound_name: compoundWithDetails,
        original_price: numOriginal ? (numOriginal + numProfit) * 1_000_000 : null,
        paid_amount: sellerCashReturn ? sellerCashReturn * 1_000_000 : null,
        requires_expat_service: isExpat,
        contract_image_url: uploadedFileUrl,
      },
    ]);

    if (!error) {
      await notifyLead({
        category: '⚡ طلب تنازل عن شقة أقساط (البصرة)',
        summary: `المجمع: ${compoundWithDetails} | المطلوب كاش: ${sellerCashReturn} مليون د.ع`,
        extra: `خارج العراق: ${isExpat ? 'نعم' : 'لا'}`,
        phone,
      });
    }

    setIsSubmitting(false);
    if (!error) {
      setSubmitSuccess(true);
      const whatsappMsg = encodeURIComponent(
        `مرحباً عقار مخرج، قدمت طلب تنازل عن شقتي في ${compound} (${financingLabel} - ${exitLabel}) - سعر العقد: ${numOriginal} مليون، المطلوب كاش: ${sellerCashReturn} مليون.`
      );
      setTimeout(() => {
        window.open(`https://wa.me/${ADMIN_WHATSAPP}?text=${whatsappMsg}`, '_blank');
        setIsModalOpen(false);
        setSubmitSuccess(false);
        setFile(null);
      }, 1500);
    } else {
      alert('صار خطأ تقني بسيط، حاول مرة ثانية.');
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-emerald-200" dir="rtl">
      <Navbar />

      {/* زر الواتساب العائم */}
      <a
        href={`https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent('مرحباً عقار مخرج، عندي استفسار بخصوص البصرة.')}`}
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-5 left-5 bg-slate-900/95 backdrop-blur-md text-white rounded-full flex items-center gap-2.5 px-4 py-3 shadow-2xl hover:bg-emerald-700 transition-all z-40 border border-emerald-500/40"
      >
        <span className="text-xl">💬</span>
        <span className="hidden sm:inline text-xs font-extrabold">راسلنا عالواتساب</span>
      </a>

      {/* نافذة التنازل السريع عن شقق الأقساط */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/75 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl shadow-2xl p-6 sm:p-8 w-full max-w-lg relative max-h-[92vh] overflow-y-auto border border-slate-100">
            <button
              onClick={() => setIsModalOpen(false)}
              className="absolute top-5 left-5 text-slate-500 hover:text-slate-900 text-lg font-bold bg-slate-100 w-8 h-8 rounded-full flex items-center justify-center"
            >
              ✕
            </button>
            <h3 className="text-xl sm:text-2xl font-black text-slate-900 text-center mt-1">
              تنازل عن شقتك الأقساط بدون خسارة الفسخ
            </h3>
            <p className="text-center text-slate-500 text-xs sm:text-sm mt-1 mb-5">
              نعرضها بسرية تامة (بدون نشر رقمك) وبـ 0% عمولة على البائع
            </p>

            {submitSuccess ? (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-6 rounded-2xl text-center font-bold">
                🎉 استلمنا طلبك بنجاح!
                <span className="text-xs font-medium mt-2 block">جاري تحويلك للواتساب حتى نكمل التفاصيل وياك...</span>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="bg-slate-900 text-white p-4 rounded-2xl space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setExitMode('instant')}
                      className={`py-2 px-2 rounded-xl text-[11px] font-extrabold ${
                        exitMode === 'instant' ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      بنفس سعر الشركة (بدون زيادة)
                    </button>
                    <button
                      type="button"
                      onClick={() => setExitMode('fast_profit')}
                      className={`py-2 px-2 rounded-xl text-[11px] font-extrabold ${
                        exitMode === 'fast_profit' ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      بربح بسيط أقل من السوق
                    </button>
                  </div>

                  <div className={`grid ${exitMode === 'fast_profit' ? 'grid-cols-3' : 'grid-cols-2'} gap-2`}>
                    <div>
                      <label className="block text-[10px] text-slate-300 font-bold mb-1">سعر العقد (مليون)</label>
                      <input
                        type="number"
                        min="0"
                        value={originalPrice}
                        onChange={(e) => setOriginalPrice(e.target.value)}
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-2 text-white font-bold text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-300 font-bold mb-1">الواصل (مليون)</label>
                      <input
                        type="number"
                        min="0"
                        value={paidAmount}
                        onChange={(e) => setPaidAmount(e.target.value)}
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-2 text-white font-bold text-sm"
                      />
                    </div>
                    {exitMode === 'fast_profit' && (
                      <div>
                        <label className="block text-[10px] text-emerald-300 font-bold mb-1">الزيادة (مليون)</label>
                        <input
                          type="number"
                          min="0"
                          value={desiredProfit}
                          onChange={(e) => setDesiredProfit(e.target.value)}
                          className="w-full bg-slate-800 border border-emerald-500/50 rounded-lg px-2.5 py-2 text-emerald-300 font-bold text-sm"
                        />
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-800">
                    <span className="text-red-300 font-bold">لو فسخت ويه الشركة تخسر: ~{cancellationPenalty} مليون</span>
                    <span className="text-emerald-400 font-black">تستلم كاش: {sellerCashReturn} مليون</span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    والمتبقي بذمة المشتري للشركة: {remainingInstallments} مليون د.ع
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setFinancingType('developer')}
                    className={`p-2.5 rounded-xl text-xs font-bold border ${
                      financingType === 'developer'
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    أقساط ويه الشركة
                  </button>
                  <button
                    type="button"
                    onClick={() => setFinancingType('bank')}
                    className={`p-2.5 rounded-xl text-xs font-bold border ${
                      financingType === 'bank'
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    قرض مصرفي / مبادرة
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-extrabold text-slate-700 mb-1">اسم المجمع بالبصرة</label>
                  <input
                    required
                    type="text"
                    value={compound}
                    onChange={(e) => setCompound(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-medium outline-none focus:border-emerald-600"
                    placeholder="مثال: مجمع الأمل، الجوهرة، عين البصرة، الرفاه"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-slate-700 mb-1">رقم الواتساب</label>
                  <input
                    required
                    type="tel"
                    dir="ltr"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm text-left font-bold outline-none focus:border-emerald-600"
                    placeholder="077... أو +964..."
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-slate-700 mb-1">صورة العقد أو الوصل (اختياري حالياً)</label>
                  <div className="relative border-2 border-dashed border-slate-300 rounded-xl p-3 hover:bg-slate-50 text-center">
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      onChange={handleFileChange}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                    <span className="text-xs font-bold text-slate-600">
                      {file ? `✓ ${file.name}` : '📁 اضغط لرفع صورة العقد أو الوصل'}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 bg-blue-50/70 p-3 rounded-xl border border-blue-100">
                  <input
                    type="checkbox"
                    id="expat"
                    checked={isExpat}
                    onChange={(e) => setIsExpat(e.target.checked)}
                    className="w-4 h-4 accent-emerald-600"
                  />
                  <label htmlFor="expat" className="text-xs font-bold text-slate-700 cursor-pointer">
                    أني خارج العراق وأحتاج متابعة خاصة
                  </label>
                </div>
                <button
                  disabled={isSubmitting}
                  type="submit"
                  className="w-full bg-slate-900 hover:bg-emerald-600 text-white font-extrabold text-sm py-3.5 rounded-xl transition-all shadow-lg"
                >
                  {isSubmitting ? 'جاري إرسال طلبك...' : 'دز الطلب وكمل عالواتساب ←'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* القسم الأول الصافي: 4 خيارات واضحة مباشرة */}
      <section className="relative py-14 sm:py-20 overflow-hidden text-white bg-slate-950">
        <div className="absolute inset-0 z-0">
          <Image
            src="/images/hero-iraq.jpg"
            alt="عقارات وإيجارات البصرة"
            fill
            sizes="100vw"
            className="object-cover object-center opacity-35"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-b from-slate-950/90 via-slate-950/85 to-slate-950" />
        </div>

        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center max-w-3xl mx-auto mb-12 space-y-4">
            <span className="inline-block px-4 py-1.5 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-extrabold border border-emerald-400/30">
              أول خريطة ذكية لإيجارات وعقارات وشركات البصرة
            </span>
            <h1 className="text-3xl sm:text-5xl font-black leading-tight">
              لا تنغش بإيجار أو سعر بيت أو مقاول..{' '}
              <span className="text-emerald-400">كل شي واضح بالبصرة على الخريطة</span>
            </h1>
            <p className="text-slate-300 text-sm sm:text-lg font-medium">
              اختر شنو تحتاج اليوم — كل خدماتنا مجانية لصاحب البيت والمستأجر:
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* 1. إيجارات البصرة على الخريطة (طريقة صاحبندان) */}
            <Link
              href="/explore"
              className="bg-white text-slate-900 p-7 rounded-3xl shadow-2xl transition-all hover:-translate-y-1 flex flex-col justify-between border-2 border-emerald-500 relative group"
            >
              <span className="absolute top-5 left-5 bg-emerald-100 text-emerald-800 text-[11px] font-black px-3 py-1 rounded-full">
                بأسعار معلنة بدون «عالخاص»
              </span>
              <div>
                <div className="text-4xl mb-3">🗺️</div>
                <h2 className="text-2xl font-black mb-2 group-hover:text-emerald-600 transition-colors">
                  خريطة إيجارات وعقارات البصرة
                </h2>
                <p className="text-slate-600 text-sm leading-relaxed mb-5">
                  شقق مفروشة VIP لمهندسي الشركات النفطية، شقق عائلية، وبيوت للبيع موزعة مباشرة على شوارع وأحياء البصرة الحقيقية.
                </p>
              </div>
              <span className="font-black text-sm text-emerald-700">
                افتح خريطة الإيجارات والبيع الآن ←
              </span>
            </Link>

            {/* 2. شركات التشطيب والطاقة */}
            <Link
              href="/services"
              className="bg-emerald-600 hover:bg-emerald-500 text-white p-7 rounded-3xl shadow-2xl transition-all hover:-translate-y-1 flex flex-col justify-between border border-emerald-400/40 relative"
            >
              <span className="absolute top-5 left-5 bg-slate-950/80 text-emerald-300 text-[11px] font-black px-3 py-1 rounded-full">
                3 عروض أسعار مجاناً
              </span>
              <div>
                <div className="text-4xl mb-3">🛠️</div>
                <h2 className="text-2xl font-black mb-2">شركات تشطيب، طاقة شمسية، وتبريد</h2>
                <p className="text-emerald-50 text-sm leading-relaxed mb-5">
                  احسب تكلفة ترميم شقتك لتأجيرها بضعف السعر، أو منظومة الطاقة الشمسية والسبالت — وخلي 3 شركات بالبصرة يتنافسون لخدمتك.
                </p>
              </div>
              <span className="font-black text-sm bg-slate-950/30 self-start px-4 py-2 rounded-xl">
                احسب التكلفة واطلب عروضك ←
              </span>
            </Link>

            {/* 3. معرفة السعر الحقيقي */}
            <Link
              href="/ai-advisor"
              className="bg-white text-slate-900 p-7 rounded-3xl shadow-xl transition-all hover:-translate-y-1 flex flex-col justify-between border border-slate-200 group"
            >
              <div>
                <div className="text-4xl mb-3">📊</div>
                <h2 className="text-2xl font-black mb-2 group-hover:text-emerald-600 transition-colors">
                  بيش ينباع أو يتأجّر بيتي اليوم بالبصرة؟
                </h2>
                <p className="text-slate-600 text-sm leading-relaxed mb-5">
                  اعرف النطاق السعري العادل حسب منطقتك ونوع السند (طابو صرف، عقد مجمع، أو زراعي) ومتوسط الإيجار الشهري بـ 30 ثانية.
                </p>
              </div>
              <span className="font-extrabold text-sm text-emerald-700">
                احسب سعر عقارك مجاناً ←
              </span>
            </Link>

            {/* 4. المراوس أو التنازل عن الأقساط */}
            <div className="bg-slate-900 text-white p-7 rounded-3xl shadow-xl border border-slate-700 flex flex-col justify-between">
              <div>
                <div className="text-4xl mb-3">🔄</div>
                <h2 className="text-2xl font-black mb-2">أريد أراوس عقاري أو أتنازل عن أقساطي</h2>
                <p className="text-slate-300 text-sm leading-relaxed mb-5">
                  راوس بيتك أو شقتك أو سيارتك بسرية تامة، أو تنازل عن شقتك الأقساط بنفس سعر الشركة بدون غرامة فسخ و0% عمولة عالبائع.
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <Link
                  href="/swap"
                  className="flex-1 text-center bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold py-2.5 px-4 rounded-xl text-xs sm:text-sm transition-colors"
                >
                  قدّم طلب مراوس
                </Link>
                <button
                  onClick={() => setIsModalOpen(true)}
                  className="flex-1 bg-white/10 hover:bg-white/20 border border-white/20 text-white font-extrabold py-2.5 px-4 rounded-xl text-xs sm:text-sm transition-colors"
                >
                  تنازل عن أقساطك
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* القسم الثاني: واجهة إيجارات البصرة الحية (أسلوب صاحبندان — تسويق واضح للمستأجر والمالك) */}
      <section className="py-16 bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <span className="inline-block bg-amber-100 text-amber-900 text-xs font-black px-3 py-1 rounded-full mb-2">
                🔑 سوق إيجارات البصرة (الشركات النفطية والمجمعات والعوائل)
              </span>
              <h2 className="text-2xl sm:text-4xl font-black text-slate-900">
                أحدث الشقق للإيجار بالبصرة — بأسعار واضحة
              </h2>
              <p className="text-slate-600 text-sm mt-1 font-medium">
                تصفح الأسعار والمناطق مباشرة على الخريطة بدون دوخة الجروبات، أو اعرض شقتك للإيجار مجاناً.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Link
                href="/explore"
                className="bg-slate-900 hover:bg-emerald-600 text-white font-extrabold px-5 py-3 rounded-xl text-xs sm:text-sm transition-colors"
              >
                🗺️ شوف الكل عالخريطة
              </Link>
              <Link
                href="/add"
                className="bg-amber-400 hover:bg-amber-500 text-slate-950 font-black px-5 py-3 rounded-xl text-xs sm:text-sm transition-colors"
              >
                ★ أجّر شقتك أسرع (دبوس VIP)
              </Link>
            </div>
          </div>

          {featuredRentals.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-10">
              {featuredRentals.map((item) => (
                <Link
                  key={item.id}
                  href="/explore"
                  className={`rounded-3xl overflow-hidden bg-slate-50 border-2 transition-all hover:-translate-y-1 hover:shadow-xl flex flex-col ${
                    item.is_vip ? 'border-amber-400 shadow-md' : 'border-slate-200'
                  }`}
                >
                  <div className="relative h-44 w-full bg-slate-200">
                    <img
                      src={item.image_url || FALLBACK_RENT_IMG}
                      alt={item.title}
                      className="w-full h-full object-cover"
                    />
                    {item.is_vip && (
                      <span className="absolute top-3 right-3 bg-amber-500 text-white text-[11px] font-black px-2.5 py-1 rounded-full shadow">
                        ★ VIP مميز
                      </span>
                    )}
                    <span className="absolute bottom-3 right-3 bg-slate-950/85 text-white text-[11px] font-bold px-2.5 py-1 rounded-lg">
                      📍 {item.district}
                    </span>
                  </div>
                  <div className="p-4 flex flex-col flex-1 justify-between">
                    <div>
                      <h3 className="font-extrabold text-slate-900 text-sm line-clamp-2 mb-1">{item.title}</h3>
                      <p className="text-xs text-slate-500 font-semibold">
                        {item.area_sqm ? `${item.area_sqm}م²` : ''}{item.rooms ? ` • ${item.rooms} غرف` : ''}
                      </p>
                    </div>
                    <div className="mt-3 pt-3 border-t border-slate-200 flex items-center justify-between">
                      <span className="text-sm font-black text-emerald-700">{formatRentPrice(item)}</span>
                      <span className="text-[11px] font-extrabold text-slate-500">عالخريطة ←</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}

          {/* دعوة مباشرة لأصحاب الشقق المؤجرة في البصرة (الربح الفوري من الدبوس الذهبي + التجديد) */}
          <div className="bg-gradient-to-l from-slate-900 to-slate-800 text-white rounded-3xl p-6 sm:p-8 flex flex-col lg:flex-row items-center justify-between gap-6">
            <div className="space-y-1.5 text-center lg:text-right">
              <h3 className="text-xl sm:text-2xl font-black">
                عندك شقة للإيجار بالبصرة وتريد مستأجرين جادّين من الشركات والعوائل؟
              </h3>
              <p className="text-slate-300 text-xs sm:text-sm">
                انشرها مجاناً بدقيقة، أو ثبّتها <strong>بدبوس ذهبي VIP</strong> بأعلى الخريطة بـ 20 ألف د.ع شهرياً. وإذا شقتك قديمة، احسب تكلفة تجديدها وضاعف إيجارها الشهري!
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-3 shrink-0">
              <Link
                href="/add"
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold px-6 py-3.5 rounded-xl text-sm transition-colors"
              >
                + اعرض شقتك للإيجار مجاناً
              </Link>
              <Link
                href="/services"
                className="bg-white/10 hover:bg-white/20 border border-white/20 text-white font-extrabold px-5 py-3.5 rounded-xl text-sm transition-colors"
              >
                جدّد شقتك وضاعف الإيجار
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* القسم الثالث: للشركات والمغتربين */}
      <section className="py-14 bg-slate-50">
        <div className="max-w-6xl mx-auto px-4 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-3xl p-7 shadow-sm border border-slate-200 flex flex-col justify-between">
            <div>
              <span className="inline-block bg-emerald-100 text-emerald-800 text-xs font-extrabold px-3 py-1 rounded-full mb-3">
                لشركات التشطيب، الطاقة الشمسية، التبريد والمطابخ بالبصرة
              </span>
              <h3 className="text-xl sm:text-2xl font-black text-slate-900 mb-2">
                تريد زبائن جاهزين للشغل بالبصرة؟
              </h3>
              <p className="text-slate-600 text-sm leading-relaxed mb-5">
                سجّل شركتك أو مكتبك الهندسي ويانا واستلم أول زبونين جادّين مجاناً للتجربة قبل ما تدفع أي شي.
              </p>
            </div>
            <Link
              href="/b2b"
              className="inline-block text-center bg-slate-900 hover:bg-emerald-600 text-white font-extrabold py-3 px-6 rounded-xl text-sm transition-colors"
            >
              سجّل شركتك مجاناً الآن ←
            </Link>
          </div>

          <div className="bg-slate-900 text-white rounded-3xl p-7 shadow-lg border border-slate-800 flex flex-col justify-between">
            <div>
              <span className="inline-block bg-amber-500/20 text-amber-300 text-xs font-extrabold px-3 py-1 rounded-full mb-3">
                للعراقيين المغتربين خارج البلد
              </span>
              <h3 className="text-xl sm:text-2xl font-black mb-2">
                تريد تشتري أو ترمّم بيت بالبصرة وأنت بالخارج؟
              </h3>
              <p className="text-slate-300 text-sm leading-relaxed mb-5">
                لا تشتري على الصور بس. نوفرلك كشف موقعي مصوّر بفيديو كامل وواضح للعقار قبل ما تحوّل أي مبلغ.
              </p>
            </div>
            <a
              href={`https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent('مرحباً عقار مخرج، أني خارج العراق وأريد تفاصيل خدمة الكشف الموقعي المصور بالبصرة.')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block text-center bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold py-3 px-6 rounded-xl text-sm transition-colors"
            >
              اطلب الكشف الموقعي عالواتساب ←
            </a>
          </div>
        </div>
      </section>

      {/* الفوتر */}
      <footer className="bg-slate-900 text-slate-400 py-12">
        <div className="max-w-6xl mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="relative w-32 h-12 bg-white/95 px-3 py-1.5 rounded-xl overflow-hidden">
              <Image src="/logo.png" alt="عقار مخرج" fill sizes="128px" className="object-contain p-1" />
            </div>
            <div className="text-xs leading-relaxed">
              <p className="text-white font-bold">عقار مَخْرَج — البصرة، العراق</p>
              <p dir="ltr" className="text-right">+964 772 639 4755 • info@aqarmakhraj.com</p>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-5 text-xs font-bold">
            <Link href="/explore" className="hover:text-white">خريطة الإيجارات</Link>
            <Link href="/ai-advisor" className="hover:text-white">أسعار البصرة</Link>
            <Link href="/services" className="hover:text-white">تشطيب وطاقة</Link>
            <Link href="/swap" className="hover:text-white">المراوس</Link>
            <Link href="/opportunities" className="hover:text-white">فرص التنازل</Link>
            <Link href="/privacy" className="hover:text-white">الخصوصية</Link>
            <Link href="/terms" className="hover:text-white">الشروط</Link>
          </div>
        </div>
        <div className="text-center text-[11px] text-slate-500 mt-8 border-t border-slate-800 pt-5">
          جميع الحقوق محفوظة © 2026 عقار مَخْرَج
        </div>
      </footer>
    </main>
  );
}