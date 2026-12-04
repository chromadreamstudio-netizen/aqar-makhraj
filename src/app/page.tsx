'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import { supabase } from '@/lib/supabase';
import { ADMIN_WHATSAPP } from '@/lib/basraData';

interface MarketListing {
  id: string;
  title: string;
  listing_type: string;
  district: string;
  property_category: string;
  area_sqm: number;
  rooms: number;
  price: number;
  currency: string;
  price_period: string;
  image_url: string;
  is_vip: boolean;
}

const TRUTH_REPORTS = [
  {
    badge: 'تحقيق السندات',
    stat: 'فرق 45%',
    title: 'فخ الطابو الزراعي (سند 25) مقابل الطابو الصرف بالبصرة',
    desc: 'عشرات المشترين يدفعون سعر طابو صرف على عقار زراعي أو فيه تجاوز. افحص نوع السند والسعر الحقيقي لمنطقتك قبل لا تدفع دينار عربون.',
    cta: 'اطلب الفحص الأولي للسند والسعر',
    href: '/verify',
  },
  {
    badge: 'حقيقة عائد الإيجار',
    stat: '350$ ⬅️ 800$',
    title: 'شلون شقة قديمة بالجزائر أو الطويسة تضاعف إيجارها',
    desc: 'شقق قديمة تتأجر بـ 350$ بينما مهندسو الشركات النفطية يدفعون 750$–900$ للشقة المجددة المؤثثة. احسب تكلفة الترميم وقارن 3 عروض شركات مجاناً.',
    cta: 'احسب تكلفة الإنهاءات والطاقة',
    href: '/services',
  },
  {
    badge: 'حقيقة المجمعات',
    stat: '0% عمولة',
    title: 'لا تفسخ عقد شقتك بالمجمع وتخسر 15% غرامة للشركة!',
    desc: 'بدل خسارة غرامة الفسخ، تنازل عن شقتك بسعر التعاقد القديم عبر نظام البيع الصامت بدون ما ينتشر رقمك للدلالين وبـ 0% عمولة عالبائع.',
    cta: 'اطلب تقييم التنازل أو المراوس',
    href: '/opportunities',
  },
];

const FREE_TOOLS = [
  {
    icon: '🗺️',
    title: 'خريطة كل شبر بالبصرة',
    tag: 'إيجار • بيع • أراضي',
    desc: 'أسعار حقيقية ومعلنة مباشرة على شوارع ومجمعات البصرة بدون كلمة السعر عالخاص.',
    href: '/explore',
  },
  {
    icon: '🛠️',
    title: '3 عروض إنهاءات وطاقة مجاناً',
    tag: '0% عمولة عالبيت',
    desc: 'ترميم وإنهاءات، طاقة شمسية لصيف الـ 52°، سبالت، مطابخ PVC وإيزوكام من شركات وخلفات البصرة.',
    href: '/services',
  },
  {
    icon: '🛡️',
    title: 'شبكة الثقة (فحص السند والسعر)',
    tag: 'فحص أولي مجاني',
    desc: 'ارفع صورة السند وأدخل السعر لتعرف مؤشر الخطورة (Risk Score) وتطلب تقرير أمان ميداني قبل العربون.',
    href: '/verify',
  },
  {
    icon: '📊',
    title: 'مؤشر أسعار البصرة 2026',
    tag: 'نتيجة بـ 30 ثانية',
    desc: 'اعرف النطاق السعري العادل لبيتك أو شقتك حسب المنطقة ونوع السند ومتوسط الإيجار الفعلي.',
    href: '/ai-advisor',
  },
];

export default function HomePage() {
  const [listings, setListings] = useState<MarketListing[]>([]);

  useEffect(() => {
    let active = true;
    supabase
      .from('market_listings')
      .select('id,title,listing_type,district,property_category,area_sqm,rooms,price,currency,price_period,image_url,is_vip')
      .eq('status', 'active')
      .order('is_vip', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(6)
      .then(({ data }) => {
        if (active && data) setListings(data as MarketListing[]);
      });
    return () => {
      active = false;
    };
  }, []);

  const waVoiceUrl = `https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent(
    'السلام عليكم فريق عقار مخرج بالبصرة، أريد استشارة سريعة حول عقار أو خدمة:'
  )}`;

  const formatPrice = (item: MarketListing) => {
    const val = Number(item.price || 0);
    const curr = (item.currency || '').trim();
    if (curr === 'USD' || curr === '$') {
      return `$${val.toLocaleString('en-US')}${item.listing_type === 'rent' ? ' / شهر' : ''}`;
    }
    if (curr.includes('مليون') || (item.listing_type !== 'rent' && val > 0 && val < 10000)) {
      return `${val.toLocaleString('en-US')} مليون د.ع`;
    }
    if (val >= 1000000) {
      return `${(val / 1000000).toFixed(val % 1000000 === 0 ? 0 : 1)} مليون د.ع${item.listing_type === 'rent' ? ' / شهر' : ''}`;
    }
    return `${val.toLocaleString('en-US')} د.ع${item.listing_type === 'rent' ? ' / شهر' : ''}`;
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 overflow-x-hidden" dir="rtl">
      <Navbar />

      {/* 1) HERO SECTION */}
      <section className="relative overflow-hidden bg-slate-950 text-white">
        <img
          src="/images/hero-iraq.jpg"
          alt="عقارات ومجمعات البصرة والعراق"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-80 brightness-105"
        />
        <div className="absolute inset-0 bg-gradient-to-l from-slate-950/92 via-slate-950/65 to-slate-950/25" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-20">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-extrabold mb-5">
              <span>🛡️ المرجع الجريء للحقيقة والأمان العقاري — ننطلق من البصرة إلى العراق والخليج</span>
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black leading-tight tracking-tight mb-5">
              لا تنغش <span className="text-amber-400">بسعر</span>.. ولا <span className="text-emerald-400">بسند</span>.. ولا <span className="text-amber-400">بمقاول</span>!
            </h1>

            <p className="text-slate-200 text-sm sm:text-xl leading-relaxed mb-7 max-w-2xl">
              أول منصة عراقية بالبصرة تضع مصلحتك قبل الدلال والمقاول: خريطة حية لعقارات البصرة (إيجار، بيع، أراضي) بدون «السعر عالخاص»، مقارنة <strong className="text-white">3 عروض إنهاءات وطاقة شمسية مجاناً</strong>، وحماية قانونية وهندسية عبر <strong className="text-white">شبكة الثقة والفحص الهندسي</strong> قبل العربون.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl">
              <Link
                href="/explore"
                className="w-full text-center bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black px-5 py-4 rounded-2xl text-sm sm:text-base shadow-lg shadow-emerald-500/25 transition"
              >
                🗺️ خريطة البصرة (إيجار • بيع • أراضي)
              </Link>
              <Link
                href="/services"
                className="w-full text-center bg-amber-400 hover:bg-amber-300 text-slate-950 font-black px-5 py-4 rounded-2xl text-sm sm:text-base shadow-lg shadow-amber-400/20 transition"
              >
                🛠️ 3 عروض ترميم وطاقة شمسية مجاناً
              </Link>
              <Link
                href="/verify"
                className="w-full text-center bg-white hover:bg-slate-100 text-slate-950 font-black px-5 py-4 rounded-2xl text-sm sm:text-base shadow-lg transition"
              >
                🛡️ فحص أولي للسند والسعر قبل العربون
              </Link>
              <a
                href={waVoiceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full text-center bg-white/10 hover:bg-white/20 border border-white/25 text-white font-extrabold px-5 py-4 rounded-2xl text-sm sm:text-base backdrop-blur-sm transition"
              >
                🎙️ دزّ بصمة صوتية بالواتساب
              </a>
            </div>
          </div>

          {/* 4 TRUST METRICS */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mt-10 sm:mt-12">
            {[
              { k: 'بدون عالخاص', v: 'أسعار حقيقية معلنة عالخريطة' },
              { k: '3 عروض مجاناً', v: 'شركات إنهاءات وطاقة وخلفات البصرة' },
              { k: 'فحص هندسي + سند', v: 'كاميرا حرارية وتدقيق سند قبل الدفع' },
              { k: 'خصوصية 100%', v: 'بيع صامت ومراوس بدون إزعاج الدلالين' },
            ].map((stat) => (
              <div
                key={stat.k}
                className="bg-white/5 border border-white/10 backdrop-blur-md rounded-2xl p-4"
              >
                <div className="text-amber-400 font-black text-base sm:text-lg">{stat.k}</div>
                <div className="text-slate-300 text-xs sm:text-sm mt-1">{stat.v}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2) FREE TOOLS + FLAGSHIP PROPERTY SNAGGING CARD */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-emerald-700 font-black text-xs uppercase tracking-wider bg-emerald-100 px-3 py-1 rounded-full">
              منظومة الحماية والأدوات الذكية
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-3">
              أدواتك الذكية قبل أن تدفع ديناراً واحداً
            </h2>
          </div>
          <Link href="/pricing" className="text-sm font-extrabold text-emerald-700 hover:underline">
            قارن بين المجاني وباقات PRO وVIP ←
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {FREE_TOOLS.map((tool) => (
            <Link
              key={tool.href}
              href={tool.href}
              className="group bg-white rounded-3xl p-6 border border-slate-200 hover:border-emerald-400 hover:shadow-xl transition flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="text-3xl">{tool.icon}</span>
                  <span className="text-[11px] font-black bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-full">
                    {tool.tag}
                  </span>
                </div>
                <h3 className="text-lg font-black text-slate-900 group-hover:text-emerald-700 transition mb-2">
                  {tool.title}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">{tool.desc}</p>
              </div>
              <div className="mt-5 text-xs font-black text-emerald-700 group-hover:-translate-x-1 transition">
                ابدأ الآن مجاناً ←
              </div>
            </Link>
          ))}
        </div>

        {/* بطاقة بارزة للخدمة الاستراتيجية: الفحص الهندسي المستقل قبل الشراء */}
        <div className="mt-7 bg-slate-950 text-white rounded-3xl p-6 sm:p-8 border border-amber-500/35 shadow-2xl relative overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(16,185,129,0.2),transparent_50%),radial-gradient(circle_at_bottom_right,rgba(245,158,11,0.16),transparent_45%)] pointer-events-none" />
          <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-8 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-black bg-amber-400 text-slate-950 px-3 py-1 rounded-full">
                  📐 خدمة استراتيجية جديدة — Property Snagging
                </span>
                <span className="text-xs font-extrabold text-emerald-300 bg-emerald-500/15 border border-emerald-400/30 px-3 py-1 rounded-full">
                  البصرة • بغداد • أربيل • المحافظات
                </span>
              </div>
              <h3 className="text-2xl sm:text-3xl font-black leading-snug">
                الفحص الهندسي المستقل واستلام العقارات قبل الشراء
              </h3>
              <p className="text-slate-300 text-sm sm:text-base leading-relaxed max-w-2xl">
                نكشف التسريبات المخفية، ضعف العزل الحراري، عيوب الكهرباء والتأريض، وتفريغ البورسلين بأجهزة متقدمة (كاميرا حرارية، مقياس رطوبة، وميزان ليزر) ونسلّمك تقريراً هندسياً مصوّراً يجبر المطور على الإصلاح مجاناً أو يخفض السعر لصالحك.
              </p>
              <div className="flex flex-wrap gap-2 pt-1 text-xs font-bold text-slate-200">
                <span className="bg-white/10 px-3 py-1.5 rounded-xl">🌡️ تصوير حراري بدون تكسير</span>
                <span className="bg-white/10 px-3 py-1.5 rounded-xl">⚡ فحص تأريض وأحمال السبالت</span>
                <span className="bg-amber-400/15 text-amber-300 border border-amber-400/30 px-3 py-1.5 rounded-xl">
                  🛡️ خصم 30% مع باقة درع المشتري (هندسي + سند)
                </span>
              </div>
            </div>

            <div className="lg:col-span-4 flex flex-col gap-3">
              <Link
                href="/services/snagging"
                className="w-full text-center bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black py-4 px-5 rounded-2xl text-sm sm:text-base shadow-lg transition"
              >
                🧮 احسب تكلفة الفحص واحجز الآن ←
              </Link>
              <Link
                href="/services/snagging#sample-report"
                className="w-full text-center bg-white/10 hover:bg-white/20 border border-white/20 text-white font-extrabold py-3 px-5 rounded-2xl text-xs sm:text-sm transition"
              >
                📄 شاهد نموذج التقرير الهندسي المصوّر
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 3) LIVE BASRA LISTINGS PREVIEW */}
      {listings.length > 0 && (
        <section className="bg-white border-y border-slate-200 py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <span className="text-amber-700 font-black text-xs bg-amber-100 px-3 py-1 rounded-full">
                  🗺️ خريطة البصرة الحية
                </span>
                <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-3">
                  أحدث العقارات والإيجارات والأراضي بأسعار معلنة
                </h2>
              </div>
              <Link
                href="/explore"
                className="inline-flex items-center justify-center bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-sm px-5 py-3 rounded-xl transition"
              >
                افتح الخريطة التفاعلية الكاملة ←
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {listings.map((item) => (
                <Link
                  key={item.id}
                  href="/explore"
                  className="group bg-slate-50 rounded-3xl overflow-hidden border border-slate-200 hover:border-emerald-400 hover:shadow-lg transition"
                >
                  <div className="relative h-48 overflow-hidden bg-slate-200">
                    <img
                      src={item.image_url || '/images/hero-iraq.jpg'}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                    />
                    <div className="absolute top-3 right-3 flex gap-1.5">
                      {item.is_vip && (
                        <span className="bg-amber-400 text-slate-950 text-xs font-black px-3 py-1 rounded-full shadow">
                          ★ VIP مثبّت
                        </span>
                      )}
                      <span className="bg-slate-900/85 text-white text-xs font-bold px-3 py-1 rounded-full">
                        📍 {item.district}
                      </span>
                    </div>
                  </div>
                  <div className="p-5">
                    <div className="text-emerald-700 font-black text-xl mb-1">
                      {formatPrice(item)}
                    </div>
                    <h3 className="font-extrabold text-slate-900 text-base line-clamp-1 mb-2">
                      {item.title}
                    </h3>
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-500 flex-wrap">
                      {item.area_sqm ? <span>📐 {item.area_sqm} م²</span> : null}
                      {item.rooms ? <span>• 🛏️ {item.rooms} غرف</span> : null}
                      {item.property_category ? <span>• {item.property_category}</span> : null}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 4) THREE VISUAL CARDS (BUYER / SELLER / VIP PRO) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-slate-700 font-black text-xs bg-slate-200 px-3 py-1 rounded-full">
            حلول ذكية لكل أطراف السوق العراقي
          </span>
          <h2 className="text-2xl sm:text-4xl font-black text-slate-900 mt-3">
            مسارات مصمّمة لثقافة البصرة.. ومبنية للتوسع بالخليج
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-7">
          {/* BUYER CARD */}
          <div className="bg-white rounded-3xl overflow-hidden border border-slate-200 shadow-sm hover:shadow-xl transition flex flex-col">
            <div className="relative h-56 overflow-hidden">
              <img
                src="/images/buyer-iraq.jpg"
                alt="للمشتري والمستأجر والمغترب في العراق"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent" />
              <div className="absolute bottom-4 right-4 left-4 text-white">
                <span className="text-xs font-black bg-emerald-500 text-slate-950 px-2.5 py-1 rounded-full">
                  للمشتري والمستأجر والمغترب
                </span>
                <h3 className="text-xl font-black mt-2">اشترِ واستأجر بأمان كامل</h3>
              </div>
            </div>
            <div className="p-6 flex-1 flex flex-col justify-between">
              <ul className="space-y-2.5 text-sm text-slate-700 font-medium mb-6">
                <li>✓ <strong>الفحص الهندسي قبل الاستلام:</strong> كاميرا حرارية ورطوبة وليزر + تقرير مصوّر.</li>
                <li>✓ <strong>تقرير الأمان القانوني:</strong> تدقيق السند والميدان قبل دفع العربون.</li>
                <li>✓ <strong>شقق مؤثثة VIP:</strong> جاهزة لمهندسي الشركات النفطية والعوائل بأسعار واضحة.</li>
                <li>✓ <strong>فرص التنازل:</strong> شقق أقساط أقل من سعر الشركة المطورة اليوم.</li>
              </ul>
              <Link
                href="/services/snagging"
                className="block text-center bg-emerald-600 hover:bg-emerald-700 text-white font-black py-3.5 rounded-2xl text-sm transition"
              >
                اطلب الفحص الهندسي ودرع المشتري ←
              </Link>
            </div>
          </div>

          {/* SELLER CARD */}
          <div className="bg-white rounded-3xl overflow-hidden border border-slate-200 shadow-sm hover:shadow-xl transition flex flex-col">
            <div className="relative h-56 overflow-hidden">
              <img
                src="/images/seller-iraq.jpg"
                alt="لصاحب العقار والبائع في البصرة"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent" />
              <div className="absolute bottom-4 right-4 left-4 text-white">
                <span className="text-xs font-black bg-amber-400 text-slate-950 px-2.5 py-1 rounded-full">
                  لصاحب العقار والبائع
                </span>
                <h3 className="text-xl font-black mt-2">بع وأجّر وراوس بخصوصية تامة</h3>
              </div>
            </div>
            <div className="p-6 flex-1 flex flex-col justify-between">
              <ul className="space-y-2.5 text-sm text-slate-700 font-medium mb-6">
                <li>✓ <strong>البيع الصامت (0% عمولة):</strong> بيع أو تنازل بدون نشر رقمك للفضوليين.</li>
                <li>✓ <strong>الأقساط الآمنة بين الأفراد:</strong> حوّل بيتك الكاش إلى بيع بالتقسيط محمي قانونياً.</li>
                <li>✓ <strong>المراوس الذكي:</strong> بدّل شقتك أو بيتك أو سيارتك بسرية ومطابقة ذكية.</li>
                <li>✓ <strong>جهّزها وأجّرها:</strong> رمّم شقتك القديمة عبر شركاتنا وضاعف إيجارها للشركات.</li>
              </ul>
              <Link
                href="/add"
                className="block text-center bg-slate-900 hover:bg-slate-800 text-white font-black py-3.5 rounded-2xl text-sm transition"
              >
                اعرض عقارك أو شقتك مجاناً ←
              </Link>
            </div>
          </div>

          {/* VIP & PRO CARD */}
          <div className="bg-slate-950 text-white rounded-3xl overflow-hidden border border-amber-500/40 shadow-xl flex flex-col">
            <div className="relative h-56 overflow-hidden">
              <img
                src="/images/vip-iraq.jpg"
                alt="نادي النخبة والمكاتب والشركات"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent" />
              <div className="absolute bottom-4 right-4 left-4">
                <span className="text-xs font-black bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 px-2.5 py-1 rounded-full">
                  PRO & VIP ELITE
                </span>
                <h3 className="text-xl font-black mt-2">للمكاتب والشركات ومستثمري الكاش</h3>
              </div>
            </div>
            <div className="p-6 flex-1 flex flex-col justify-between">
              <ul className="space-y-2.5 text-sm text-slate-200 font-medium mb-6">
                <li>★ <strong>شبكة المكاتب السرية (Blind MLS):</strong> طابق طلباتك مع مكاتب البصرة بحفظ عمولة 50/50.</li>
                <li>★ <strong>غرفة اللقطات (مزاد 72 ساعة):</strong> اقتنص عقارات أقل من السوق بـ 15%–20% كاش.</li>
                <li>★ <strong>أفواج الشراء الجماعي:</strong> خصم جملة حصري 12%–15% من المطورين.</li>
                <li>★ <strong>سكن الشركات الأجنبية (B2B):</strong> عقود رسمية وفواتير لشركات النفط والفاو.</li>
              </ul>
              <Link
                href="/pricing"
                className="block text-center bg-amber-400 hover:bg-amber-300 text-slate-950 font-black py-3.5 rounded-2xl text-sm transition"
              >
                استكشف باقات PRO وVIP Elite ←
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 5) BOLD INVESTIGATIVE TRUTH SECTION */}
      <section className="bg-slate-900 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-10">
            <span className="text-amber-400 font-black text-xs uppercase tracking-wider bg-amber-400/10 border border-amber-400/30 px-3 py-1 rounded-full">
              تقارير الحقيقة — بلا مجاملة
            </span>
            <h2 className="text-2xl sm:text-4xl font-black mt-3">
              أرقام حقيقية لا يخبرك بها الدلال ولا إعلان المطور
            </h2>
            <p className="text-slate-300 mt-3 text-sm sm:text-base">
              نحن لا نبيعك وعوداً وردية؛ نحسب لك الفرق الفعلي بالأرقام حتى تحمي تعبك وتأخذ قرارك بعين مفتوحة.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TRUTH_REPORTS.map((rep) => (
              <div
                key={rep.title}
                className="bg-slate-800/80 border border-slate-700 rounded-3xl p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-xs font-extrabold text-emerald-300 bg-emerald-500/15 px-3 py-1 rounded-full">
                      {rep.badge}
                    </span>
                    <span className="text-amber-400 font-black text-lg">{rep.stat}</span>
                  </div>
                  <h3 className="text-lg font-black leading-snug mb-3">{rep.title}</h3>
                  <p className="text-sm text-slate-300 leading-relaxed mb-6">{rep.desc}</p>
                </div>
                <Link
                  href={rep.href}
                  className="inline-flex items-center justify-center bg-white/10 hover:bg-emerald-500 hover:text-slate-950 text-white font-extrabold text-sm py-3 px-4 rounded-xl transition"
                >
                  {rep.cta} ←
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6) SAAS PRICING BANNER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="bg-gradient-to-l from-emerald-700 via-emerald-800 to-slate-950 rounded-3xl p-8 sm:p-12 text-white shadow-2xl flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
          <div className="max-w-2xl">
            <span className="inline-block bg-amber-400 text-slate-950 font-black text-xs px-3 py-1 rounded-full mb-3">
              نظام الباقات والعضويات — زين كاش
            </span>
            <h2 className="text-2xl sm:text-4xl font-black leading-tight">
              مجاني للمواطن.. وأدوات ربح مضاعفة للمكاتب والشركات والمستثمرين
            </h2>
            <p className="text-emerald-100 mt-3 text-sm sm:text-base">
              ابدأ مجاناً اليوم، أو فعّل دبوس VIP الذهبي بـ 20 ألف دينار، أو اشترك بباقة PRO وVIP Elite بخصم 25% للاشتراك السنوي.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0 w-full lg:w-auto">
            <Link
              href="/pricing"
              className="w-full sm:w-auto text-center bg-amber-400 hover:bg-amber-300 text-slate-950 font-black px-7 py-4 rounded-2xl text-base shadow-lg transition"
            >
              شاهد الباقات والأسعار ←
            </Link>
            <a
              href={waVoiceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto text-center bg-white/15 hover:bg-white/25 border border-white/30 text-white font-extrabold px-6 py-4 rounded-2xl text-base transition"
            >
              تواصل واتساب مباشر
            </a>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-slate-950 text-slate-400 border-t border-slate-800 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
            <div className="md:col-span-2">
              <div className="flex items-center gap-3 mb-3">
                <div className="bg-white/95 px-2.5 py-1.5 rounded-xl inline-flex items-center">
                  <img src="/brand-logo.png" alt="عقار مخرج" className="h-9 w-auto object-contain" />
                </div>
                <div className="text-white font-black text-xl">
                  عقار <span className="text-emerald-400">مخرج</span> — البصرة
                </div>
              </div>
              <p className="text-sm leading-relaxed max-w-md">
                المرجع الجريء للحقيقة والأمان العقاري في البصرة والعراق. نبني الثقة بالشفافية المطلقة، الفحص الهندسي وفحص السند قبل العربون، وتمكين المكاتب والشركات الموثقة.
              </p>
            </div>
            <div>
              <div className="text-white font-extrabold text-sm mb-3">الأدوات والمنصة</div>
              <ul className="space-y-2 text-sm">
                <li><Link href="/explore" className="hover:text-emerald-400">خريطة كل شبر بالبصرة</Link></li>
                <li><Link href="/services" className="hover:text-emerald-400">شركات الإنهاءات والطاقة</Link></li>
                <li><Link href="/services/snagging" className="hover:text-amber-400 text-amber-300 font-bold">الفحص الهندسي قبل الشراء</Link></li>
                <li><Link href="/verify" className="hover:text-emerald-400">شبكة الثقة (فحص السند)</Link></li>
                <li><Link href="/ai-advisor" className="hover:text-emerald-400">مؤشر أسعار البصرة 2026</Link></li>
              </ul>
            </div>
            <div>
              <div className="text-white font-extrabold text-sm mb-3">الأعمال والقانونية</div>
              <ul className="space-y-2 text-sm">
                <li><Link href="/pricing" className="hover:text-emerald-400">الباقات والأسعار (SaaS)</Link></li>
                <li><Link href="/swap" className="hover:text-emerald-400">المراوس الذكي السري</Link></li>
                <li><Link href="/opportunities" className="hover:text-emerald-400">فرص التنازل والأقساط</Link></li>
                <li><Link href="/b2b" className="hover:text-emerald-400">بوابة المطورين والشركات</Link></li>
                <li>
                  <Link href="/privacy" className="hover:text-emerald-400">الخصوصية</Link> •{' '}
                  <Link href="/terms" className="hover:text-emerald-400">الشروط</Link>
                </li>
              </ul>
            </div>
          </div>
          <div className="border-t border-slate-800 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <span>© 2026 عقار مخرج (Aqar Makhraj) — جميع الحقوق محفوظة.</span>
            <span>واتساب البصرة المباشر: +964 772 639 4755</span>
          </div>
        </div>
      </footer>
    </div>
  );
}