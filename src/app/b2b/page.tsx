'use client';

import { useState } from 'react';
import Navbar from '../../components/Navbar';
import { supabase } from '../../lib/supabase';
import { ADMIN_WHATSAPP, notifyLead } from '../../lib/basraData';

const PARTNER_ZONE_GROUPS: { label: string; items: string[] }[] = [
  {
    label: '📍 نطاق شامل',
    items: [
      'كل البصرة',
      'شط العرب والتنومة والأكوات وحي الموظفين',
      'مركز البصرة (الجزائر، العشار، الطويسة، الحكيمية)',
      'القبلة وحي بغداد والطوبة والنخيلة',
      'أبو الخصيب (كوت الحجاج، حمدان، الفيروزية، السيمر)',
      'الزبير والمربد وأم قصر والفاو',
      'المجمعات السكنية بالبصرة',
    ],
  },
  {
    label: '🏗️ مجمعات سكنية محددة',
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
    ],
  },
  {
    label: '📍 أحياء صغيرة ومقاطعات محددة',
    items: [
      'شط العرب - الأكوات الثالثة',
      'شط العرب - الأكوات الثانية',
      'شط العرب - حي الموظفين',
      'التنومة',
      'القبلة - حي بغداد',
      'الجزائر',
      'الطويسة',
      'الحكيمية',
      'دور الضباط',
      'البراضعية',
      'الجنينة',
      'حي المهندسين',
      'حي الخضراء',
      'أبو الخصيب - كوت الحجاج',
      'أبو الخصيب - الفيروزية',
      'الزبير - المربد الجديد',
    ],
  },
  {
    label: '🇮🇶 محافظات التوسع القادمة (قائمة انتظار الشركاء)',
    items: [
      'بغداد — قائمة انتظار الانطلاق القادم',
      'النجف الأشرف — قائمة انتظار الانطلاق القادم',
      'كربلاء المقدسة — قائمة انتظار الانطلاق القادم',
      'أربيل — قائمة انتظار الانطلاق القادم',
      'ذي قار (الناصرية) — قائمة انتظار الانطلاق القادم',
      'محافظة عراقية أخرى — قائمة انتظار الانطلاق',
    ],
  },
];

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

export default function B2BPage() {
  const [tab, setTab] = useState<'register' | 'login'>('register');

  // تسجيل شريك جديد (مكتب عقار / إدارة مجمع / مقاول وشركة خدمات)
  const [companyName, setCompanyName] = useState('');
  const [partnerCategory, setPartnerCategory] = useState('مكتب عقار / وسيط عقاري');
  const [workDistrict, setWorkDistrict] = useState('كل البصرة');
  const [phone, setPhone] = useState('');
  const [mapsUrl, setMapsUrl] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  // تسجيل دخول الشركاء المسجّلين مسبقاً
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginMsg, setLoginMsg] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const cleanAdminWa =
    normalizeIraqiPhone(String(ADMIN_WHATSAPP || '9647726394755')) ||
    '9647726394755';

  const isWaitlistCity = workDistrict.includes('قائمة انتظار');

  const resolvePartnerTier = (cat: string): 'office' | 'developer' | 'contractor' => {
    if (cat.includes('مكتب عقار')) return 'office';
    if (cat.includes('مجمع سكني') || cat.includes('مطور')) return 'developer';
    return 'contractor';
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!companyName.trim() || !phone.trim()) {
      setFormError('يرجى إدخال اسم المكتب أو الشركة ورقم الواتساب.');
      return;
    }

    const normalizedPhone = normalizeIraqiPhone(phone);
    if (normalizedPhone.length < 10 || normalizedPhone.length > 15) {
      setFormError('يرجى إدخال رقم واتساب عراقي صحيح (مثال: 077xxxxxxxx).');
      return;
    }

    setSubmitting(true);

    const tier = resolvePartnerTier(partnerCategory);
    const { error } = await supabase.from('verified_partners').insert([
      {
        company_name: companyName.trim(),
        specialty: partnerCategory,
        district: workDistrict,
        phone_number: normalizedPhone,
        google_maps_url: mapsUrl.trim() || null,
        partner_tier: tier,
        is_verified: false,
      },
    ]);

    if (!error) {
      trackMetaEvent('Lead', {
        content_name: `b2b_partner_${tier}`,
        district: workDistrict,
      });

      await notifyLead({
        category: isWaitlistCity
          ? '🇮🇶 تسجيل شريك لقائمة انتظار المحافظات'
          : '🏢 تسجيل شريك B2B جديد بالبصرة (3 أشهر مجاناً)',
        summary: `الجهة: ${companyName.trim()} | التخصص: ${partnerCategory} | النطاق: ${workDistrict}`,
        extra: mapsUrl.trim() ? `الخريطة: ${mapsUrl.trim()}` : 'بدون رابط خريطة',
        phone: normalizedPhone,
      });
      setSuccess(true);
      setCompanyName('');
      setPhone('');
      setMapsUrl('');
    } else {
      setFormError(
        'رقم الهاتف مسجّل مسبقاً أو حدث خطأ تقني. يمكنك التواصل معنا مباشرة على الواتساب لتفعيل حسابك ونشر عروضك مجاناً.'
      );
    }
    setSubmitting(false);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoggingIn(true);
    setLoginMsg('');
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoggingIn(false);
    if (error) {
      setLoginMsg('بيانات الدخول غير صحيحة أو لم يتم تفعيل حسابك بعد.');
    } else {
      window.location.href = '/admin';
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 font-sans pb-16" dir="rtl">
      <Navbar />

      <section className="bg-slate-950 text-white py-14 px-4">
        <div className="max-w-5xl mx-auto text-center space-y-4">
          <span className="inline-block bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 px-4 py-1.5 rounded-full text-xs font-extrabold">
            بوابة الشراكات والأعمال (B2B) — نشر مجاني 100% لمدة 3 أشهر
          </span>
          <h1 className="text-3xl sm:text-5xl font-black leading-tight">
            نوصلك بزبائن جادين داخل حيّك بالبصرة..{' '}
            <span className="text-emerald-400">بدون أي اشتراك أو رسوم مقدمة</span>
          </h1>
          <p className="text-slate-300 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
            سواء كنت مكتب عقار، إدارة مجمع سكني، أو مقاول وشركة بناء وترميم وطاقة شمسية: ألغينا الاشتراكات المقدمة وفتحنا النشر على خريطة أحياء البصرة مجاناً لمدة 3 أشهر مع متابعة ميدانية منظمة لطلبات المشترين والعملاء.
          </p>
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-4 -mt-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
          <div className="bg-white p-6 rounded-3xl shadow-md border border-slate-200">
            <div className="text-3xl mb-3">🏢</div>
            <h2 className="text-xl font-black text-slate-900 mb-2">
              لمكاتب العقار وإدارات المجمعات السكنية
            </h2>
            <ul className="space-y-2 text-sm text-slate-600 font-medium">
              <li>✓ <strong>نشر مجاني 100% لمدة 3 أشهر</strong> على خريطة الـ 73 حياً صغيراً ومجمعاً سكنياً بالبصرة — 0 د.ع مقدم.</li>
              <li>✓ مطابقة فورية مع طلبات المشترين الجادين في حيّك الصغير والتنسيق المباشر مع مدير عملياتنا بالبصرة.</li>
              <li>✓ عرض منظم لوحدات الكاش والأقساط والتنازل للمجمعات السكنية بأسعار معلنة وواضحة.</li>
            </ul>
          </div>

          <div className="bg-white p-6 rounded-3xl shadow-md border border-slate-200">
            <div className="text-3xl mb-3">🛠️</div>
            <h2 className="text-xl font-black text-slate-900 mb-2">
              للمقاولين وشركات البناء والترميم، الطاقة الشمسية، التكييف والمطابخ
            </h2>
            <ul className="space-y-2 text-sm text-slate-600 font-medium">
              <li>✓ <strong>0 د.ع مقدم أو اشتراك شهري</strong> — شراكة نجاح بعمولة متفق عليها عند التعاقد واستلام العربون فقط.</li>
              <li>✓ نتحمل عنك الإعلانات وحساب التكلفة الأولي وفلترة الحي الصغير والمساحة وموعد المباشرة الفعلي.</li>
              <li>✓ تحويل منظم لطلبات الكشف الميداني والتسعير الجادة فقط عبر فريقنا بالبصرة.</li>
            </ul>
          </div>
        </div>

        <div className="max-w-xl mx-auto bg-white p-6 sm:p-8 rounded-3xl shadow-xl border border-slate-200">
          <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1.5 rounded-2xl mb-6">
            <button
              type="button"
              onClick={() => {
                setTab('register');
                setFormError('');
              }}
              className={`py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition-all ${
                tab === 'register' ? 'bg-slate-900 text-white shadow' : 'text-slate-600'
              }`}
            >
              تسجيل مكتب أو شركة (مجاناً)
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('login');
                setFormError('');
              }}
              className={`py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition-all ${
                tab === 'login' ? 'bg-slate-900 text-white shadow' : 'text-slate-600'
              }`}
            >
              دخول الشركاء المسجلين
            </button>
          </div>

          {tab === 'register' ? (
            success ? (
              <div className="text-center py-6 space-y-4">
                <div className="text-5xl">✅</div>
                <h3 className="text-xl font-black text-emerald-700">
                  {isWaitlistCity
                    ? 'تم تسجيلكم في قائمة أولوية الانطلاق للمحافظات!'
                    : 'تم تسجيلكم في شبكة شركاء البصرة مجاناً (3 أشهر)!'}
                </h3>
                <p className="text-sm text-slate-600 font-medium leading-relaxed">
                  {isWaitlistCity
                    ? 'نركز حالياً على إغلاق العمليات في البصرة، وستكون لكم الأولوية القصوى فور إطلاق محافظتكم.'
                    : 'سيتواصل معكم فريقنا بالبصرة عبر الواتساب لتفعيل حسابكم واستلام أول دفعة من عروضكم لنشرها مجاناً على الخريطة.'}
                </p>
                <a
                  href={`https://wa.me/${cleanAdminWa}?text=${encodeURIComponent(
                    `السلام عليكم إدارة عقار مَخْرَج بالبصرة، سجلنا للتو في بوابة الشركاء (${partnerCategory} — ${workDistrict}) ونرغب بتفعيل النشر المجاني لمدة 3 أشهر وإرسال عروضنا.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackMetaEvent('Contact', { source: 'b2b_activate_wa' })}
                  className="inline-block bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold px-6 py-3 rounded-xl text-sm"
                >
                  💬 إرسال أول العروض وتفعيل الحساب عبر الواتساب
                </a>
              </div>
            ) : (
              <form onSubmit={handleRegister} className="space-y-4">
                {formError && (
                  <div className="bg-red-50 border border-red-200 text-red-700 text-xs font-bold p-3 rounded-xl">
                    ⚠️ {formError}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                    اسم المكتب العقاري / المجمع / الشركة / المقاول
                  </label>
                  <input
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="مثال: مكتب النور للعقارات — شط العرب"
                    className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-sm outline-none focus:border-emerald-600"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                      التخصص الرئيسي
                    </label>
                    <select
                      value={partnerCategory}
                      onChange={(e) => setPartnerCategory(e.target.value)}
                      className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-sm outline-none focus:border-emerald-600"
                    >
                      <option value="مكتب عقار / وسيط عقاري">مكتب عقار / وسيط عقاري</option>
                      <option value="إدارة مجمع سكني / مطور عقاري">إدارة مجمع سكني / مطور عقاري</option>
                      <option value="بناء وترميم وإنهاءات">بناء وترميم وإنهاءات</option>
                      <option value="بناء هيكل وبتلو ومحلات">بناء هيكل وبتلو ومحلات</option>
                      <option value="طاقة شمسية">طاقة شمسية</option>
                      <option value="تكييف وسبالت">تكييف وسبالت</option>
                      <option value="مطابخ وPVC">مطابخ وPVC</option>
                      <option value="عزل سطوح">عزل سطوح</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                      نطاق العمل (الحي أو المحافظة)
                    </label>
                    <select
                      value={workDistrict}
                      onChange={(e) => setWorkDistrict(e.target.value)}
                      className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-sm outline-none focus:border-emerald-600"
                    >
                      {PARTNER_ZONE_GROUPS.map((grp) => (
                        <optgroup key={grp.label} label={grp.label}>
                          {grp.items.map((zone) => (
                            <option key={zone} value={zone}>
                              {zone}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </div>
                </div>

                {isWaitlistCity && (
                  <div className="bg-amber-50 border border-amber-200 text-amber-950 text-xs font-bold p-3 rounded-xl leading-relaxed">
                    🇮🇶 ملاحظة: الإطلاق التشغيلي الحالي مفعّل في محافظة البصرة بالكامل، وتسجيلك هنا يحجز لك أولوية الشراكة التأسيسية فور فتح محافظتك.
                  </div>
                )}

                <div>
                  <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                    رقم واتساب المسؤول
                  </label>
                  <input
                    required
                    type="tel"
                    dir="ltr"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="077xxxxxxxx أو +96477..."
                    className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-sm text-left outline-none focus:border-emerald-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                    رابط مقر المكتب / الشركة على خرائط جوجل (اختياري للتوثيق)
                  </label>
                  <input
                    type="url"
                    value={mapsUrl}
                    onChange={(e) => setMapsUrl(e.target.value)}
                    placeholder="https://maps.google.com/..."
                    className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-semibold text-sm outline-none focus:border-emerald-600"
                  />
                </div>

                <button
                  disabled={submitting}
                  type="submit"
                  className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-400 text-white font-extrabold py-4 rounded-xl text-sm shadow-lg transition-all"
                >
                  {submitting
                    ? 'جاري التسجيل...'
                    : isWaitlistCity
                    ? 'احجز أولويتك في قائمة المحافظات القادمة ←'
                    : 'انضم لشبكة البصرة وانشر مجاناً 3 أشهر ←'}
                </button>
              </form>
            )
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                  البريد الإلكتروني للشركة
                </label>
                <input
                  required
                  type="email"
                  dir="ltr"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-sm outline-none focus:border-emerald-600"
                />
              </div>
              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                  كلمة المرور
                </label>
                <input
                  required
                  type="password"
                  dir="ltr"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-sm outline-none focus:border-emerald-600"
                />
              </div>
              {loginMsg && (
                <p className="text-xs font-bold text-red-600 text-center">{loginMsg}</p>
              )}
              <button
                disabled={loggingIn}
                type="submit"
                className="w-full bg-slate-900 hover:bg-emerald-600 text-white font-extrabold py-3.5 rounded-xl text-sm transition-all"
              >
                {loggingIn ? 'جاري التحقق...' : 'تسجيل دخول الشركاء'}
              </button>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}