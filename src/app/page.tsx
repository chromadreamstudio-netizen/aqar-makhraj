'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import Navbar from '../components/Navbar';
import { supabase } from '../lib/supabase';
import { ADMIN_WHATSAPP, notifyLead } from '../lib/basraData';

export default function Home() {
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

      {/* نافذة حاسبة وتقديم طلب التنازل عن الأقساط */}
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
                {/* حاسبة سريعة داخل النافذة */}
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

      {/* القسم الأول الصافي: رسالة واحدة + 4 خيارات واضحة مباشرة بدون أي تشتت */}
      <section className="relative py-14 sm:py-20 overflow-hidden text-white bg-slate-950">
        <div className="absolute inset-0 z-0">
          <Image
            src="/images/hero-iraq.jpg"
            alt="عقارات ومجمعات البصرة"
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
              دليل البصرة الذكي للأسعار والشركات والعقارات
            </span>
            <h1 className="text-3xl sm:text-5xl font-black leading-tight">
              لا تنغش بسعر بيت أو مقاول..{' '}
              <span className="text-emerald-400">كل شي واضح بالبصرة بمكان واحد</span>
            </h1>
            <p className="text-slate-300 text-sm sm:text-lg font-medium">
              اختر شنو تحتاج اليوم، وكل أدواتنا مجانية بالكامل لصاحب البيت وطالب السعر:
            </p>
          </div>

          {/* المربعات الأربعة الواضحة — يفهمها الزائر في 3 ثوانٍ */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* 1. شركات التشطيب والطاقة */}
            <Link
              href="/services"
              className="bg-emerald-600 hover:bg-emerald-500 text-white p-7 rounded-3xl shadow-2xl transition-all hover:-translate-y-1 flex flex-col justify-between border border-emerald-400/40 relative"
            >
              <span className="absolute top-5 left-5 bg-slate-950/80 text-emerald-300 text-[11px] font-black px-3 py-1 rounded-full">
                مجاناً 100% لصاحب البيت
              </span>
              <div>
                <div className="text-4xl mb-3">🛠️</div>
                <h2 className="text-2xl font-black mb-2">أريد شركات تشطيب، طاقة شمسية، أو تبريد</h2>
                <p className="text-emerald-50 text-sm leading-relaxed mb-5">
                  احسب التكلفة التقريبية لبيتك أو شقتك بالبصرة بـ 30 ثانية، وخلي 3 شركات موثّقة يتنافسون يقدمولك أفضل سعر.
                </p>
              </div>
              <span className="font-black text-sm bg-slate-950/30 self-start px-4 py-2 rounded-xl">
                احسب التكلفة واطلب 3 عروض ←
              </span>
            </Link>

            {/* 2. معرفة السعر الحقيقي */}
            <Link
              href="/ai-advisor"
              className="bg-white text-slate-900 p-7 rounded-3xl shadow-xl transition-all hover:-translate-y-1 flex flex-col justify-between border border-slate-200 group"
            >
              <div>
                <div className="text-4xl mb-3">📊</div>
                <h2 className="text-2xl font-black mb-2 group-hover:text-emerald-600 transition-colors">
                  بيش ينباع بيتي أو شقتي اليوم بالبصرة؟
                </h2>
                <p className="text-slate-600 text-sm leading-relaxed mb-5">
                  اعرف النطاق السعري الحقيقي حسب منطقتك ونوع السند (طابو صرف، عقد مجمع، أو زراعي) وشكد يجيب إيجار بالشهر.
                </p>
              </div>
              <span className="font-extrabold text-sm text-emerald-700">
                اعرف سعر عقارك مجاناً بـ 30 ثانية ←
              </span>
            </Link>

            {/* 3. خريطة البصرة للإيجار والبيع */}
            <Link
              href="/explore"
              className="bg-white text-slate-900 p-7 rounded-3xl shadow-xl transition-all hover:-translate-y-1 flex flex-col justify-between border border-slate-200 group"
            >
              <div>
                <div className="text-4xl mb-3">🗺️</div>
                <h2 className="text-2xl font-black mb-2 group-hover:text-emerald-600 transition-colors">
                  أدور شقة للإيجار أو بيت للشراء بالبصرة
                </h2>
                <p className="text-slate-600 text-sm leading-relaxed mb-5">
                  شوف الأسعار الحقيقية مباشرة على خريطة شوارع البصرة (شقق للمهندسين والعوائل والمجمعات) بدون كلمة «السعر عالخاص».
                </p>
              </div>
              <span className="font-extrabold text-sm text-emerald-700">
                افتح خريطة شوارع البصرة ←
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

          {/* شريط ثقة قصير وواضح */}
          <div className="mt-10 grid grid-cols-2 sm:grid-cols-4 gap-4 text-center border-t border-white/10 pt-8">
            <div>
              <p className="text-lg sm:text-xl font-black text-emerald-400">17 منطقة ومجمع</p>
              <p className="text-xs text-slate-400 mt-0.5">تغطية حقيقية لمدينة البصرة</p>
            </div>
            <div>
              <p className="text-lg sm:text-xl font-black text-white">0% عمولة</p>
              <p className="text-xs text-slate-400 mt-0.5">مجاناً لصاحب البيت وطالب السعر</p>
            </div>
            <div>
              <p className="text-lg sm:text-xl font-black text-emerald-400">خصوصية كاملة</p>
              <p className="text-xs text-slate-400 mt-0.5">ما ننشر رقمك للدلالين والفضوليين</p>
            </div>
            <div>
              <p className="text-lg sm:text-xl font-black text-white">رد فوري</p>
              <p className="text-xs text-slate-400 mt-0.5">متابعة وتنظيم كامل عالواتساب</p>
            </div>
          </div>
        </div>
      </section>

      {/* قسم مختصر: للشركات والمغتربين */}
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

      {/* الفوتر المختصر */}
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
            <Link href="/ai-advisor" className="hover:text-white">أسعار البصرة</Link>
            <Link href="/services" className="hover:text-white">تشطيب وطاقة</Link>
            <Link href="/explore" className="hover:text-white">خريطة البصرة</Link>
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