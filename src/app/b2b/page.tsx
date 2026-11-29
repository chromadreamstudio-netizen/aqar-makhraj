'use client';

import { useState } from 'react';
import Navbar from '../../components/Navbar';
import { supabase } from '../../lib/supabase';
import { ADMIN_WHATSAPP, notifyLead } from '../../lib/basraData';

export default function B2BPage() {
  const [tab, setTab] = useState<'register' | 'login'>('register');

  // تسجيل شريك جديد (مطور عقاري أو شركة إكساء/طاقة/مطابخ)
  const [companyName, setCompanyName] = useState('');
  const [partnerCategory, setPartnerCategory] = useState('إكساء وترميم');
  const [phone, setPhone] = useState('');
  const [mapsUrl, setMapsUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  // تسجيل دخول الشركاء المسجّلين مسبقاً
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginMsg, setLoginMsg] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim() || !phone.trim()) return;
    setSubmitting(true);

    const { error } = await supabase.from('verified_partners').insert([
      {
        company_name: companyName.trim(),
        specialty: partnerCategory,
        district: 'البصرة',
        phone_number: phone.trim(),
        google_maps_url: mapsUrl.trim() || null,
      },
    ]);

    if (!error) {
      await notifyLead({
        category: '🏢 تسجيل شريك B2B جديد بالبصرة',
        summary: `الشركة: ${companyName.trim()} | المجال: ${partnerCategory}`,
        extra: mapsUrl.trim() ? `الخريطة: ${mapsUrl.trim()}` : 'بدون رابط خريطة',
        phone: phone.trim(),
      });
      setSuccess(true);
      setCompanyName('');
      setPhone('');
      setMapsUrl('');
    } else {
      alert('رقم الهاتف مسجّل مسبقاً أو حدث خطأ تقني. يمكنك التواصل معنا مباشرة على الواتساب.');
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
            بوابة الشراكات والأعمال (B2B) — البصرة
          </span>
          <h1 className="text-3xl sm:text-5xl font-black leading-tight">
            نوصلك بزبائن جاهزين للصرف في البصرة..{' '}
            <span className="text-emerald-400">ومؤهَّلين بالذكاء الاصطناعي</span>
          </h1>
          <p className="text-slate-300 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
            سواء كنت مطوّراً عقارياً لمجمع سكني، أو شركة إكساء، طاقة شمسية، تكييف، أو مطابخ: توقّف عن حرق ميزانيتك على إعلانات تجلب فضوليين واستلم طلبات مؤكّدة جاهزة للتنفيذ.
          </p>
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-4 -mt-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
          <div className="bg-white p-6 rounded-3xl shadow-md border border-slate-200">
            <div className="text-3xl mb-3">🛠️</div>
            <h2 className="text-xl font-black text-slate-900 mb-2">لشركات الإكساء، الطاقة الشمسية، التكييف والمطابخ</h2>
            <ul className="space-y-2 text-sm text-slate-600 font-medium">
              <li>✓ استلام أول <strong>طلبَين مؤهَّلين مجاناً</strong> للتجربة الفعلية.</li>
              <li>✓ نتأكد من المنطقة، المساحة، وجدية الزبون قبل عرض الطلب.</li>
              <li>✓ نظام شحن مرن عبر <strong>زين كاش</strong> بدون التزامات شهرية إلزامية.</li>
            </ul>
          </div>

          <div className="bg-white p-6 rounded-3xl shadow-md border border-slate-200">
            <div className="text-3xl mb-3">🏗️</div>
            <h2 className="text-xl font-black text-slate-900 mb-2">للمطورين العقاريين والمجمعات السكنية</h2>
            <ul className="space-y-2 text-sm text-slate-600 font-medium">
              <li>✓ حل ملفات العملاء المتعثرين بالتنازل المنظّم بدلاً من الفسخ والنزاعات.</li>
              <li>✓ تحويل المشترين المؤهلين بالكاش مباشرة إلى مكاتب مبيعاتكم.</li>
              <li>✓ دبابيس VIP مميزة لوحداتكم على خريطة البصرة التفاعلية.</li>
            </ul>
          </div>
        </div>

        <div className="max-w-xl mx-auto bg-white p-6 sm:p-8 rounded-3xl shadow-xl border border-slate-200">
          <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1.5 rounded-2xl mb-6">
            <button
              type="button"
              onClick={() => setTab('register')}
              className={`py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition-all ${
                tab === 'register' ? 'bg-slate-900 text-white shadow' : 'text-slate-600'
              }`}
            >
              تسجيل شركة جديدة (مجاناً)
            </button>
            <button
              type="button"
              onClick={() => setTab('login')}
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
                <h3 className="text-xl font-black text-emerald-700">تم تسجيل شركتك في شبكة البصرة بنجاح!</h3>
                <p className="text-sm text-slate-600 font-medium">
                  سيتواصل معك فريق الشراكات عبر الواتساب لتأكيد بيانات المقر وتفعيل رصيدك المجاني (أول زبونين).
                </p>
                <a
                  href={`https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent(
                    'مرحباً عقار مخرج، سجلت شركتي في بوابة الشركاء بالبصرة وأرغب بتفعيل الحساب واستلام أول طلبين مجاناً.'
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold px-6 py-3 rounded-xl text-sm"
                >
                  💬 تسريع التفعيل عبر الواتساب
                </a>
              </div>
            ) : (
              <form onSubmit={handleRegister} className="space-y-4">
                <div>
                  <label className="block text-xs font-extrabold text-slate-700 mb-1.5">اسم الشركة / المطور / الورشة</label>
                  <input
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="مثال: شركة البصرة للطاقة الشمسية والإكساء"
                    className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-sm outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-slate-700 mb-1.5">التخصص الرئيسي</label>
                  <select
                    value={partnerCategory}
                    onChange={(e) => setPartnerCategory(e.target.value)}
                    className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-sm outline-none focus:border-emerald-600"
                  >
                    <option value="إكساء وترميم">إكساء وترميم</option>
                    <option value="طاقة شمسية">طاقة شمسية</option>
                    <option value="تكييف وسبالت">تكييف وسبالت</option>
                    <option value="مطابخ وPVC">مطابخ وPVC</option>
                    <option value="عزل أسطح">عزل أسطح</option>
                    <option value="مطور عقاري / مجمع سكني">مطور عقاري / مجمع سكني</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-slate-700 mb-1.5">رقم واتساب المسؤول في البصرة</label>
                  <input
                    required
                    type="tel"
                    dir="ltr"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+964 77..."
                    className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-sm text-left outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-slate-700 mb-1.5">رابط مقر الشركة على خرائط جوجل (للتوثيق)</label>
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
                  {submitting ? 'جاري التسجيل...' : 'انضم لشبكة شركاء البصرة مجاناً ←'}
                </button>
              </form>
            )
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1.5">البريد الإلكتروني للشركة</label>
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
                <label className="block text-xs font-extrabold text-slate-700 mb-1.5">كلمة المرور</label>
                <input
                  required
                  type="password"
                  dir="ltr"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-sm outline-none focus:border-emerald-600"
                />
              </div>
              {loginMsg && <p className="text-xs font-bold text-red-600 text-center">{loginMsg}</p>}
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