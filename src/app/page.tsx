'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import Navbar from '../components/Navbar';
import { supabase } from '../lib/supabase';
import {
  ADMIN_WHATSAPP,
  BASRA_DISTRICTS,
  USD_TO_IQD_MARKET,
  findBasraDistrict,
  notifyLead,
} from '../lib/basraData';

export default function Home() {
  // التبديل بين حاسبة سعر البصرة وحاسبة التخارج في الهيرو
  const [heroTab, setHeroTab] = useState<'valuation' | 'exit'>('valuation');

  // متغيرات الحاسبة السريعة لأسعار البصرة
  const [quickDistrict, setQuickDistrict] = useState<string>(BASRA_DISTRICTS[6].name);
  const [quickArea, setQuickArea] = useState<string>('120');
  const [quickCondition, setQuickCondition] = useState<'finished' | 'old' | 'skeleton'>('finished');

  const selectedDist = findBasraDistrict(quickDistrict);
  const areaNum = Math.max(20, parseFloat(quickArea) || 0);
  const condFactor = quickCondition === 'finished' ? 1 : quickCondition === 'old' ? 0.78 : 0.62;
  const quickUsd = Math.round(areaNum * selectedDist.baseSqmUsd * condFactor);
  const quickIqdMillion = Math.round((quickUsd * USD_TO_IQD_MARKET) / 1_000_000);

  // متغيرات حاسبة التخارج من التقسيط (فكرة عقار مخرج الأساسية)
  const [originalPrice, setOriginalPrice] = useState<string>('150');
  const [paidAmount, setPaidAmount] = useState<string>('40');
  const [exitMode, setExitMode] = useState<'instant' | 'fast_profit'>('instant');
  const [desiredProfit, setDesiredProfit] = useState<string>('10');
  const [financingType, setFinancingType] = useState<'developer' | 'bank'>('developer');

  // نافذة تسجيل وحدة للتخارج
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [phone, setPhone] = useState('');
  const [compound, setCompound] = useState('');
  const [isExpat, setIsExpat] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);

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

    const financingLabel = financingType === 'developer' ? 'أقساط شركة مطورة' : 'قرض عقاري / مصرفي';
    const exitLabel = exitMode === 'instant' ? 'تخارج فوري بدون سرقفلية' : 'بيع سريع أقل من سعر الشركة';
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
        category: '⚡ طلب تخارج / بيع صامت',
        summary: `المجمع: ${compoundWithDetails} | المطلوب كاش: ${sellerCashReturn} مليون د.ع`,
        extra: `مغترب: ${isExpat ? 'نعم' : 'لا'}`,
        phone,
      });
    }

    setIsSubmitting(false);
    if (!error) {
      setSubmitSuccess(true);
      const whatsappMsg = encodeURIComponent(
        `مرحباً عقار مخرج، سجلت وحدتي في مجمع ${compound} (${financingLabel} - ${exitLabel}) - سعر العقد الأصلي: ${numOriginal} مليون، المطلوب كاش: ${sellerCashReturn} مليون، وأريد استكمال الإجراءات.`
      );
      setTimeout(() => {
        window.open(`https://wa.me/${ADMIN_WHATSAPP}?text=${whatsappMsg}`, '_blank');
        setIsModalOpen(false);
        setSubmitSuccess(false);
        setFile(null);
      }, 1500);
    } else {
      alert('حدث خطأ أثناء الحفظ. يرجى المحاولة مرة أخرى.');
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-emerald-200" dir="rtl">
      <Navbar />

      {/* زر الواتساب العائم */}
      <a
        href={`https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent('مرحباً منصة عقار مخرج، أريد الاستفسار عن خدماتكم في البصرة.')}`}
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-6 left-6 bg-slate-900/95 backdrop-blur-md text-white rounded-full flex items-center justify-center p-3.5 sm:p-4 shadow-2xl hover:bg-emerald-950 transition-all z-40 border border-emerald-500/30"
      >
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex flex-col text-right">
            <span className="text-sm font-bold block">اسأل عقار مَخْرَج</span>
            <span className="text-xs text-emerald-400">رد فوري 24/7</span>
          </div>
          <span className="text-2xl">💬</span>
        </div>
      </a>

      {/* نافذة تسجيل وحدة للتخارج */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/70 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl shadow-2xl p-6 sm:p-8 w-full max-w-md relative max-h-[90vh] overflow-y-auto border border-slate-100">
            <button
              onClick={() => setIsModalOpen(false)}
              className="absolute top-5 left-5 text-slate-400 hover:text-slate-900 transition-colors text-lg font-bold bg-slate-100 w-8 h-8 rounded-full flex items-center justify-center"
            >
              ✕
            </button>
            <h3 className="text-2xl font-extrabold mb-2 text-slate-900 text-center mt-2">اعرض وحدتك للتخارج السريع</h3>
            <p className="text-center text-slate-500 text-sm mb-6">بيع صامت بدون نشر رقمك وبدون عمولة على البائع (0%)</p>
            {submitSuccess ? (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-6 rounded-2xl text-center font-bold text-lg">
                🎉 تم استلام طلبك بنجاح!
                <span className="text-sm font-normal mt-2 block">جاري تحويلك للواتساب للتأهيل الفوري...</span>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">أسلوب البيع المطلوب</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setExitMode('instant')}
                      className={`p-3 rounded-xl text-xs font-bold border transition-all ${
                        exitMode === 'instant'
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      تخارج فوري (بدون سرقفلية)
                    </button>
                    <button
                      type="button"
                      onClick={() => setExitMode('fast_profit')}
                      className={`p-3 rounded-xl text-xs font-bold border transition-all ${
                        exitMode === 'fast_profit'
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      بيع سريع (أقل من سعر الشركة)
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">نوع الأقساط الحالية</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setFinancingType('developer')}
                      className={`p-3 rounded-xl text-xs font-bold border transition-all ${
                        financingType === 'developer'
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      أقساط مع الشركة المطورة
                    </button>
                    <button
                      type="button"
                      onClick={() => setFinancingType('bank')}
                      className={`p-3 rounded-xl text-xs font-bold border transition-all ${
                        financingType === 'bank'
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      قرض عقاري / مصرفي
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">اسم المجمع السكني في البصرة</label>
                  <input
                    required
                    type="text"
                    value={compound}
                    onChange={(e) => setCompound(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3.5 outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                    placeholder="مثال: مجمع الأمل، الجوهرة، عين البصرة، الرفاه"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">رقم الواتساب للتواصل</label>
                  <input
                    required
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-left outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                    dir="ltr"
                    placeholder="+964 77..."
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">إرفاق صورة العقد أو الوصولات (اختياري)</label>
                  <div className="relative border-2 border-dashed border-slate-300 rounded-xl p-4 hover:bg-slate-50 cursor-pointer text-center">
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      onChange={handleFileChange}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                    <span className="text-sm font-semibold text-slate-600">
                      {file ? `✓ ${file.name}` : '📁 اضغط هنا لرفع ملف أو صورة'}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-3 bg-blue-50/60 p-3.5 rounded-xl border border-blue-100">
                  <input
                    type="checkbox"
                    id="expat"
                    checked={isExpat}
                    onChange={(e) => setIsExpat(e.target.checked)}
                    className="w-5 h-5 accent-emerald-600 rounded"
                  />
                  <label htmlFor="expat" className="text-sm font-bold text-slate-700 cursor-pointer">
                    أنا خارج العراق (أحتاج خدمة الفحص والمتابعة للمغتربين)
                  </label>
                </div>
                <button
                  disabled={isSubmitting}
                  type="submit"
                  className="w-full bg-slate-900 hover:bg-emerald-600 text-white font-extrabold text-base py-4 rounded-xl transition-all shadow-lg"
                >
                  {isSubmitting ? 'جاري تأمين بياناتك...' : 'إرسال والتحويل للواتساب'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* القسم الأول: الهيرو + عرض القيمة المالي + الحاسبة المزدوجة */}
      <section className="relative py-16 lg:py-24 min-h-[680px] flex items-center overflow-hidden text-white bg-slate-950">
        <div className="absolute inset-0 z-0">
          <Image
            src="/images/hero-iraq.jpg"
            alt="عقارات ومجمعات البصرة الحديثة"
            fill
            sizes="100vw"
            className="object-cover object-center brightness-90 contrast-105"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-l from-slate-950/95 via-slate-950/75 to-slate-950/45" />
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 w-full">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-12 items-center">
            <div className="space-y-6 order-2 lg:order-1 text-center lg:text-right">
              <span className="inline-block px-4 py-1.5 rounded-full bg-emerald-950/90 backdrop-blur-md text-emerald-300 text-xs font-extrabold tracking-wide border border-emerald-400/40">
                منظومة البصرة العقارية الذكية — شفافية كاملة بضغطة زر
              </span>
              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black leading-[1.2] tracking-tight drop-shadow-md">
                لا تدفع ديناراً لدلال أو مقاول.. <br />
                <span className="text-emerald-400">قبل أن تعرف الرقم الحقيقي بالبصرة</span>
              </h1>
              <p className="text-base sm:text-lg text-slate-200 leading-relaxed font-medium">
                احسب السعر العادل لعقارك بـ 30 ثانية، احصل على 3 عروض تنافسية للإكساء والطاقة الشمسية مجاناً، استكشف إيجارات البصرة على الخريطة الحقيقية، أو راوس وتخارج من عقارك بسرية تامة و0% عمولة على البائع.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center lg:justify-start pt-2">
                <Link
                  href="/services"
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold py-4 px-7 rounded-xl text-sm transition-all shadow-lg text-center"
                >
                  🛠️ احسب تكلفة الإكساء والطاقة الشمسية
                </Link>
                <Link
                  href="/explore"
                  className="bg-white/10 backdrop-blur-md border border-white/30 hover:bg-white/20 text-white font-extrabold py-4 px-7 rounded-xl text-sm transition-all text-center"
                >
                  🗺️ افتح خريطة البصرة التفاعلية
                </Link>
              </div>
              <div className="flex flex-wrap justify-center lg:justify-start gap-4 text-xs text-slate-300 font-bold pt-1">
                <span>✓ 0% عمولة على صاحب الطلب</span>
                <span>✓ أرقام حقيقية لسوق البصرة</span>
                <span>✓ تأهيل فوري عبر الواتساب</span>
              </div>
            </div>

            {/* الحاسبة الذكية المزدوجة في الهيرو */}
            <div className="order-1 lg:order-2">
              <div className="bg-slate-950/85 backdrop-blur-xl p-6 sm:p-7 rounded-3xl border border-white/20 shadow-2xl">
                <div className="grid grid-cols-2 gap-2 mb-6 bg-slate-900 p-1.5 rounded-2xl border border-white/10">
                  <button
                    type="button"
                    onClick={() => setHeroTab('valuation')}
                    className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-extrabold transition-all ${
                      heroTab === 'valuation'
                        ? 'bg-emerald-600 text-white shadow'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    📊 تقييم سريع بالبصرة
                  </button>
                  <button
                    type="button"
                    onClick={() => setHeroTab('exit')}
                    className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-extrabold transition-all ${
                      heroTab === 'exit'
                        ? 'bg-emerald-600 text-white shadow'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    🧮 حاسبة تخارج التقسيط
                  </button>
                </div>

                {heroTab === 'valuation' ? (
                  <div className="space-y-4">
                    <div>
                      <h2 className="text-lg font-extrabold text-white mb-1">كم يسوى عقارك اليوم في البصرة؟</h2>
                      <p className="text-xs text-slate-400">تقدير فوري حسب متوسط أسعار المناطق والمجمعات السكنية:</p>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1.5">المنطقة أو المجمع بالبصرة</label>
                      <select
                        value={quickDistrict}
                        onChange={(e) => setQuickDistrict(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-600 rounded-xl px-3.5 py-3 text-white font-bold text-sm outline-none focus:border-emerald-400"
                      >
                        {BASRA_DISTRICTS.map((d) => (
                          <option key={d.name} value={d.name}>
                            {d.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-300 mb-1.5">المساحة (م²)</label>
                        <input
                          type="number"
                          min="20"
                          value={quickArea}
                          onChange={(e) => setQuickArea(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-600 rounded-xl px-3.5 py-3 text-white font-extrabold text-sm outline-none focus:border-emerald-400"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-300 mb-1.5">حالة البناء</label>
                        <select
                          value={quickCondition}
                          onChange={(e) => setQuickCondition(e.target.value as 'finished' | 'old' | 'skeleton')}
                          className="w-full bg-slate-900 border border-slate-600 rounded-xl px-3.5 py-3 text-white font-bold text-sm outline-none focus:border-emerald-400"
                        >
                          <option value="finished">مكسي حديث / جاهز</option>
                          <option value="old">بناء قديم يحتاج تجديد</option>
                          <option value="skeleton">على الهيكل</option>
                        </select>
                      </div>
                    </div>

                    <div className="bg-emerald-950/80 p-5 rounded-2xl border border-emerald-400/35">
                      <p className="text-xs text-emerald-200 font-bold mb-1">القيمة السوقية التقديرية في {selectedDist.name}:</p>
                      <p className="text-3xl font-black text-emerald-400" dir="ltr">
                        ~ ${quickUsd.toLocaleString()}
                      </p>
                      <p className="text-xs text-slate-300 font-semibold mt-1">
                        (حوالي {quickIqdMillion.toLocaleString()} مليون دينار عراقي • متوسط الإيجار المجدد: ${selectedDist.avgRentUsd}/شهرياً)
                      </p>
                      <Link
                        href="/ai-advisor"
                        className="block text-center w-full mt-4 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold py-3 rounded-xl text-sm transition-all shadow-lg"
                      >
                        احصل على التقرير التفصيلي الكامل مجاناً ←
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="mb-4">
                      <h2 className="text-lg font-extrabold text-white mb-1">احسب موقفك قبل فسخ عقد التقسيط</h2>
                      <p className="text-xs text-slate-400">أدخل أرقام وحدتك بالمليون دينار عراقي:</p>
                    </div>

                    <div className="grid grid-cols-2 gap-2 mb-4 bg-slate-900/80 p-1 rounded-xl border border-white/10">
                      <button
                        type="button"
                        onClick={() => setExitMode('instant')}
                        className={`py-2 px-2 rounded-lg text-xs font-bold ${
                          exitMode === 'instant' ? 'bg-slate-700 text-white' : 'text-slate-400'
                        }`}
                      >
                        تخارج فوري (بدون سرقفلية)
                      </button>
                      <button
                        type="button"
                        onClick={() => setExitMode('fast_profit')}
                        className={`py-2 px-2 rounded-lg text-xs font-bold ${
                          exitMode === 'fast_profit' ? 'bg-slate-700 text-white' : 'text-slate-400'
                        }`}
                      >
                        بيع سريع بربح عادل
                      </button>
                    </div>

                    <div className={`grid ${exitMode === 'fast_profit' ? 'grid-cols-3' : 'grid-cols-2'} gap-3 mb-4`}>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-300 mb-1">سعر العقد (مليون)</label>
                        <input
                          type="number"
                          min="0"
                          value={originalPrice}
                          onChange={(e) => setOriginalPrice(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-600 rounded-xl px-3 py-2.5 text-white font-extrabold text-sm outline-none focus:border-emerald-400"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-300 mb-1">المدفوع (مليون)</label>
                        <input
                          type="number"
                          min="0"
                          value={paidAmount}
                          onChange={(e) => setPaidAmount(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-600 rounded-xl px-3 py-2.5 text-white font-extrabold text-sm outline-none focus:border-emerald-400"
                        />
                      </div>
                      {exitMode === 'fast_profit' && (
                        <div>
                          <label className="block text-[11px] font-bold text-emerald-300 mb-1">ربح مخفّض</label>
                          <input
                            type="number"
                            min="0"
                            value={desiredProfit}
                            onChange={(e) => setDesiredProfit(e.target.value)}
                            className="w-full bg-slate-900 border border-emerald-500/60 rounded-xl px-3 py-2.5 text-emerald-300 font-extrabold text-sm outline-none"
                          />
                        </div>
                      )}
                    </div>

                    <div className="mb-4 pb-3 border-b border-white/10 flex items-center justify-between">
                      <span className="text-xs text-red-300 font-bold">✕ خسارة فسخ العقد المتوقعة (15%):</span>
                      <span className="text-xl font-black text-red-400">- {cancellationPenalty} مليون</span>
                    </div>

                    <div className="bg-emerald-950/80 p-4 rounded-2xl border border-emerald-400/35">
                      <p className="text-xs text-emerald-100 mb-1">
                        الكاش الذي تستلمه عند التنازل (المتبقي للشركة: {remainingInstallments} مليون)
                      </p>
                      <p className="text-3xl font-black text-emerald-400">{sellerCashReturn} مليون د.ع</p>
                      <button
                        onClick={() => setIsModalOpen(true)}
                        className="w-full mt-3 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold py-3 rounded-xl text-sm transition-all"
                      >
                        اعرض وحدتك للتنازل مجاناً ←
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* شريط المؤشرات الحقيقية (بدون أي أرقام وهمية) */}
      <section className="py-8 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 grid grid-cols-2 lg:grid-cols-4 gap-6 text-center">
          <div>
            <p className="text-2xl sm:text-3xl font-black text-slate-900">15+ منطقة</p>
            <p className="text-xs sm:text-sm font-bold text-slate-500 mt-1">تغطية حقيقية لمجمعات وأحياء البصرة</p>
          </div>
          <div>
            <p className="text-2xl sm:text-3xl font-black text-emerald-600">0% عمولة</p>
            <p className="text-xs sm:text-sm font-bold text-slate-500 mt-1">مجاناً لصاحب البيت وطالب التسعيرة</p>
          </div>
          <div>
            <p className="text-2xl sm:text-3xl font-black text-slate-900">3 عروض</p>
            <p className="text-xs sm:text-sm font-bold text-slate-500 mt-1">منافسة شفافة من شركات موثّقة</p>
          </div>
          <div>
            <p className="text-2xl sm:text-3xl font-black text-emerald-600">تأهيل ذكي</p>
            <p className="text-xs sm:text-sm font-bold text-slate-500 mt-1">نظام مؤتمت 24/7 لحفظ وقتك وسريتك</p>
          </div>
        </div>
      </section>

      {/* مركز أدوات المنصة السوبر (6 محاور متكاملة) */}
      <section className="py-20 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-14">
            <span className="inline-block px-4 py-1.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-extrabold mb-3">
              كل ما تحتاجه لعقارك في البصرة بمكان واحد
            </span>
            <h2 className="text-3xl md:text-4xl font-black text-slate-900 mb-3">
              اختر الخدمة التي تحل مشكلتك اليوم
            </h2>
            <p className="text-slate-600 font-medium">
              صممنا كل أداة لتوفر عليك المال والوقت وتحميك من عشوائية السوق.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* 1. الإكساء والطاقة الشمسية */}
            <Link
              href="/services"
              className="bg-slate-900 text-white p-8 rounded-3xl shadow-xl hover:-translate-y-1.5 transition-all border border-emerald-500/40 relative overflow-hidden group flex flex-col justify-between"
            >
              <span className="absolute top-5 left-5 bg-emerald-500 text-slate-950 text-[11px] font-black px-3 py-1 rounded-full">
                الأكثر طلباً 🔥
              </span>
              <div>
                <div className="text-4xl mb-4">🛠️</div>
                <h3 className="text-2xl font-black mb-2 group-hover:text-emerald-400 transition-colors">
                  إكساء، صيانة ثقيلة وطاقة شمسية
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed mb-6">
                  احسب تكلفة ترميم بيتك، منظومة الطاقة الشمسية، التكييف المركزي أو المطبخ — ودع 3 شركات موثّقة بالبصرة تتنافس لخدمتك.
                </p>
              </div>
              <span className="text-emerald-400 font-extrabold text-sm">احسب التكلفة واطلب عروضك ←</span>
            </Link>

            {/* 2. المستشار الذكي */}
            <Link
              href="/ai-advisor"
              className="bg-white p-8 rounded-3xl shadow-md hover:shadow-xl hover:-translate-y-1.5 transition-all border border-slate-200 group flex flex-col justify-between"
            >
              <div>
                <div className="text-4xl mb-4">🤖</div>
                <h3 className="text-2xl font-black text-slate-900 mb-2 group-hover:text-emerald-600 transition-colors">
                  المستشار العقاري الذكي
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed mb-6">
                  اكتشف السعر الحقيقي لعقارك في أحياء ومجمعات البصرة، وتعرّف على العائد المتوقع من الإيجار أو التجديد قبل البيع.
                </p>
              </div>
              <span className="text-emerald-600 font-extrabold text-sm">احصل على تقييم فوري مجاناً ←</span>
            </Link>

            {/* 3. خريطة الإيجارات والعقارات */}
            <Link
              href="/explore"
              className="bg-white p-8 rounded-3xl shadow-md hover:shadow-xl hover:-translate-y-1.5 transition-all border border-slate-200 group flex flex-col justify-between relative"
            >
              <span className="absolute top-5 left-5 bg-blue-100 text-blue-800 text-[11px] font-extrabold px-3 py-1 rounded-full">
                شوارع البصرة الحقيقية
              </span>
              <div>
                <div className="text-4xl mb-4">🗺️</div>
                <h3 className="text-2xl font-black text-slate-900 mb-2 group-hover:text-emerald-600 transition-colors">
                  خريطة الإيجارات والعقارات
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed mb-6">
                  تصفح الشقق المفروشة لموظفي الشركات والمهندسين، الإيجارات العائلية، وفرص البيع بأسعار واضحة مباشرة على خريطة البصرة.
                </p>
              </div>
              <span className="text-emerald-600 font-extrabold text-sm">استكشف الخريطة الآن ←</span>
            </Link>

            {/* 4. المراوس الذكي */}
            <Link
              href="/swap"
              className="bg-white p-8 rounded-3xl shadow-md hover:shadow-xl hover:-translate-y-1.5 transition-all border border-slate-200 group flex flex-col justify-between"
            >
              <div>
                <div className="text-4xl mb-4">🔄</div>
                <h3 className="text-2xl font-black text-slate-900 mb-2 group-hover:text-emerald-600 transition-colors">
                  محرك المراوس الذكي
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed mb-6">
                  بدّل بيتك أو شقتك أو سيارتك بعقار آخر في البصرة مع استلام أو دفع فرق نقدي عبر خوارزمية مطابقة سرية بدون إزعاج.
                </p>
              </div>
              <span className="text-emerald-600 font-extrabold text-sm">أطلق طلب المراوس الآن ←</span>
            </Link>

            {/* 5. أضف عقارك مجاناً */}
            <Link
              href="/add"
              className="bg-white p-8 rounded-3xl shadow-md hover:shadow-xl hover:-translate-y-1.5 transition-all border border-slate-200 group flex flex-col justify-between"
            >
              <div>
                <div className="text-4xl mb-4">🏠</div>
                <h3 className="text-2xl font-black text-slate-900 mb-2 group-hover:text-emerald-600 transition-colors">
                  أضف عقارك على الخريطة مجاناً
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed mb-6">
                  انشر شقتك للإيجار أو البيع في دقيقتين مع خيار التثبيت بدبوس ذهبي VIP للوصول إلى المستأجرين والمستثمرين الجاهزين فوراً.
                </p>
              </div>
              <span className="text-emerald-600 font-extrabold text-sm">أضف عقارك الآن ←</span>
            </Link>

            {/* 6. التخارج وفحص المغتربين */}
            <div className="bg-gradient-to-br from-emerald-700 to-slate-900 text-white p-8 rounded-3xl shadow-xl flex flex-col justify-between">
              <div>
                <div className="text-4xl mb-4">🛡️</div>
                <h3 className="text-2xl font-black mb-2">تخارج التقسيط وفحص المغتربين</h3>
                <p className="text-sm text-emerald-50/90 leading-relaxed mb-6">
                  تسييل وحدات المجمعات السكنية ببيع صامت وتنازل رسمي، إضافة لخدمة تقرير الفحص الميداني المصوّر للعراقيين بالخارج قبل الشراء.
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setIsModalOpen(true)}
                  className="flex-1 bg-white text-slate-900 font-extrabold py-2.5 px-3 rounded-xl text-xs hover:bg-emerald-50 transition-colors"
                >
                  اعرض للتخارج
                </button>
                <Link
                  href="/opportunities"
                  className="flex-1 text-center bg-emerald-500/20 border border-white/30 text-white font-extrabold py-2.5 px-3 rounded-xl text-xs hover:bg-emerald-500/30 transition-colors"
                >
                  الفرص المتاحة
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* القسم الرابع: لماذا عقار مخرج مختلف عن فوضى السوق؟ */}
      <section className="py-20 bg-white border-t border-slate-100">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <h2 className="text-3xl md:text-4xl font-black text-slate-900 mb-3">
              شنو الفرق بين عقار مَخْرَج وفوضى الجروبات؟
            </h2>
            <p className="text-slate-500 font-medium">منظومة تقنية شفافة تحفظ مالك ووقتك.</p>
          </div>

          <div className="overflow-x-auto rounded-3xl shadow-md border border-slate-200">
            <table className="w-full text-right bg-white min-w-[600px]">
              <thead className="bg-slate-50">
                <tr>
                  <th className="p-5 font-bold text-slate-400 text-sm border-l border-slate-200 w-1/5">المعيار</th>
                  <th className="p-5 font-black text-lg border-l border-slate-200 w-2/5 bg-slate-900 text-white text-center">
                    عقار مَخْرَج السوبر
                  </th>
                  <th className="p-5 font-bold text-slate-500 text-center w-2/5">فيسبوك والدلالين العشوائيين</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                <tr>
                  <td className="p-5 font-bold text-slate-900 bg-slate-50 border-l border-slate-200 text-center">الأسعار</td>
                  <td className="p-5 font-semibold border-l border-slate-200 bg-emerald-50/30 text-center">
                    <span className="text-emerald-600 ml-1">✓</span> أرقام معلنة على الخريطة وحاسبات عادلة لأسعار البصرة
                  </td>
                  <td className="p-5 text-slate-500 text-center">
                    <span className="text-red-400 ml-1">✕</span> «السعر عالخاص» ومبالغة عشوائية في الأسعار
                  </td>
                </tr>
                <tr>
                  <td className="p-5 font-bold text-slate-900 bg-slate-50 border-l border-slate-200 text-center">الإكساء والصيانة</td>
                  <td className="p-5 font-semibold border-l border-slate-200 bg-emerald-50/30 text-center">
                    <span className="text-emerald-600 ml-1">✓</span> 3 عروض تنافسية مجانية من شركات موثّقة بالبصرة
                  </td>
                  <td className="p-5 text-slate-500 text-center">
                    <span className="text-red-400 ml-1">✕</span> تعامل مع مجهولين ومفاجآت بالتكلفة والتأخير
                  </td>
                </tr>
                <tr>
                  <td className="p-5 font-bold text-slate-900 bg-slate-50 border-l border-slate-200 text-center">الخصوصية</td>
                  <td className="p-5 font-semibold border-l border-slate-200 bg-emerald-50/30 text-center">
                    <span className="text-emerald-600 ml-1">✓</span> بيع ومراوس صامت — لا نعرض رقمك للفضوليين
                  </td>
                  <td className="p-5 text-slate-500 text-center">
                    <span className="text-red-400 ml-1">✕</span> عشرات الاتصالات المزعجة من وسطاء غير جادين
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* بانر خاص للمغتربين وللشركات */}
      <section className="py-16 bg-slate-50">
        <div className="max-w-6xl mx-auto px-4 grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-slate-900 text-white rounded-3xl p-8 sm:p-10 shadow-xl border border-slate-800 flex flex-col justify-between">
            <div>
              <span className="inline-block px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-extrabold mb-4">
                خدمة العراقيين في الخارج (VIP)
              </span>
              <h3 className="text-2xl font-black mb-3">تريد شراء أو تجديد عقار بالبصرة وأنت خارج العراق؟</h3>
              <p className="text-slate-300 text-sm leading-relaxed mb-6">
                لا تشتري على الصور فقط. نوفر لك خدمة الفحص الميداني المستقل بفيديو غير مقصوص ومراجعة وضع العقار قبل تحويل أي مبلغ.
              </p>
            </div>
            <a
              href={`https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent('مرحباً، أنا خارج العراق وأريد الاستفسار عن خدمة الفحص الميداني الموثق لعقار في البصرة.')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block text-center bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold py-3.5 px-6 rounded-xl text-sm transition-all"
            >
              اطلب تقرير الفحص الميداني بالواتساب ←
            </a>
          </div>

          <div className="bg-white rounded-3xl p-8 sm:p-10 shadow-md border border-slate-200 flex flex-col justify-between">
            <div>
              <span className="inline-block px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-extrabold mb-4">
                للشركات والمقاولين والمطورين بالبصرة
              </span>
              <h3 className="text-2xl font-black text-slate-900 mb-3">هل لديك شركة إكساء، طاقة شمسية، مطابخ أو تكييف؟</h3>
              <p className="text-slate-600 text-sm leading-relaxed mb-6">
                انضم لشبكة شركائنا الموثّقين في البصرة واستلم أول زبونين مؤهلين وجادّين مجاناً للتجربة قبل شحن أي رصيد.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <Link
                href="/services#partner-register"
                className="flex-1 text-center bg-slate-900 hover:bg-emerald-600 text-white font-extrabold py-3.5 px-5 rounded-xl text-sm transition-all"
              >
                سجّل شركتك مجاناً
              </Link>
              <Link
                href="/b2b"
                className="flex-1 text-center bg-slate-100 hover:bg-slate-200 text-slate-800 font-extrabold py-3.5 px-5 rounded-xl text-sm transition-all"
              >
                بوابة المطورين العقاريين
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* الفوتر */}
      <footer id="contact" className="bg-slate-900 text-slate-400 pt-16 pb-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 mb-12">
            <div className="lg:col-span-2 space-y-4 text-right">
              <Link href="/" className="inline-block">
                <div className="relative w-40 h-14 bg-white/95 px-4 py-2 rounded-2xl shadow-md overflow-hidden">
                  <Image src="/logo.png" alt="عقار مخرج" fill sizes="160px" className="object-contain scale-110 p-1" />
                </div>
              </Link>
              <p className="text-sm leading-relaxed max-w-md">
                المنظومة العقارية الذكية في البصرة: تقييم عادل، عروض إكساء وطاقة شمسية من شركات موثقة، خريطة إيجارات حقيقية، مراوس ذكي، وتخارج صامت بدون عمولة على البائع.
              </p>
              <div className="pt-2 space-y-1">
                <p className="text-white font-bold text-base" dir="ltr">+964 772 639 4755</p>
                <p className="text-slate-400 text-sm">info@aqarmakhraj.com</p>
              </div>
            </div>

            <div>
              <h4 className="text-white font-bold mb-4 text-sm">الأدوات الذكية</h4>
              <ul className="space-y-3 text-sm font-medium">
                <li><Link href="/ai-advisor" className="hover:text-white">المستشار العقاري بالبصرة</Link></li>
                <li><Link href="/services" className="hover:text-white">إكساء وطاقة شمسية</Link></li>
                <li><Link href="/explore" className="hover:text-white">خريطة الإيجارات والعقارات</Link></li>
                <li><Link href="/swap" className="hover:text-white">محرك المراوس الذكي</Link></li>
                <li><Link href="/add" className="hover:text-white">أضف عقارك مجاناً</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="text-white font-bold mb-4 text-sm">المنصة والشركاء</h4>
              <ul className="space-y-3 text-sm font-medium">
                <li><Link href="/opportunities" className="hover:text-white">فرص التخارج السريع</Link></li>
                <li><Link href="/b2b" className="hover:text-white">بوابة المطورين</Link></li>
                <li><Link href="/privacy" className="hover:text-white">سياسة الخصوصية</Link></li>
                <li><Link href="/terms" className="hover:text-white">الشروط والأحكام</Link></li>
              </ul>
            </div>
          </div>

          <div className="border-t border-slate-800 pt-6 text-center text-xs text-slate-500">
            جميع الحقوق محفوظة © 2026 عقار مَخْرَج — البصرة، العراق
          </div>
        </div>
      </footer>
    </main>
  );
}