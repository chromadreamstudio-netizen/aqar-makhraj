import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'الشروط وسياسة الاسترداد والخصوصية — Terms & Refund Policy',
  description:
    'Terms of Service, Privacy Policy, and 7-Day Refund Policy for Aqar Makhraj Oman SaaS mapping tools.',
};

export default function MuscatLegalPage() {
  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8" dir="rtl">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-3 border-b border-slate-200 pb-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
              الشروط والأحكام، سياسة الاسترداد، والخصوصية
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 font-bold mt-1">
              عقار مخرج عُمان — أداة برمجية سحابية لتحويل الإحداثيات والخرائط (SaaS)
            </p>
          </div>
          <Link
            href="/om"
            className="text-xs font-extrabold bg-slate-900 text-white px-4 py-2 rounded-xl hover:bg-slate-800 transition"
          >
            العودة لبوابة مسقط
          </Link>
        </div>

        <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
          <h2 className="text-lg font-black text-slate-900">1. طبيعة الخدمة (برنامج SaaS تقني)</h2>
          <p>
            تقدم خدمة <strong>عقار مخرج عُمان (Aqar Makhraj Oman)</strong> أدوات برمجية سحابية (Software as a Service)
            للمكاتب العقارية المرخّصة في سلطنة عُمان، تشمل تحويل إحداثيات الرسوم المساحية (UTM Zone 40N) إلى خرائط
            تفاعلية وإنشاء صفحات عرض رقمية مستقلة لكل مكتب. المنصة مزوّد تقنية وبرمجيات فقط، وليست وسيطاً عقارياً
            ولا تتدخل في أي عمليات بيع أو شراء أو تحصيل أموال الصفقات العقارية.
          </p>
        </section>

        <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
          <h2 className="text-lg font-black text-slate-900">2. الاشتراكات وسياسة الاسترداد (7 أيام)</h2>
          <p>
            تُدار المدفوعات والاشتراكات الشهرية (باقة Pro بـ 49$ شهرياً وباقة Agency بـ 99$ شهرياً) بشكل آمن عبر
            مزوّد الدفع العالمي <strong>Lemon Squeezy</strong> بصفته التاجر المسجّل (Merchant of Record).
            يمكنك إلغاء اشتراكك في أي وقت قبل تاريخ التجديد التالي، كما نلتزم بـ <strong>ضمان استرداد كامل خلال 7 أيام</strong> من
            تاريخ أول اشتراك في حال لم تناسبك الأداة، عبر مراسلة الدعم على{' '}
            <a href="mailto:info@aqarmakhraj.com" className="!text-emerald-800 font-extrabold underline">
              info@aqarmakhraj.com
            </a>.
          </p>
        </section>

        <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
          <h2 className="text-lg font-black text-slate-900">3. الخصوصية وحماية البيانات</h2>
          <p>
            لا نقوم ببيع بيانات المكاتب أو مشاركتها مع أطراف ثالثة. تُستخدم صور الكروكي المرفوعة فقط لاستخراج الإحداثيات
            ورسم موقع الأرض على الخريطة لصالح المستخدم، وتُحفظ بيانات الدفع لدى بوابة الدفع المعتمدة فقط ولا نحتفظ
            بأرقام البطاقات البنكية على خوادمنا.
          </p>
        </section>

        <hr className="border-slate-200" />

        {/* English Compliance Summary for Payment Processor Review */}
        <section dir="ltr" className="space-y-4 text-sm text-slate-700 leading-relaxed bg-slate-50 rounded-2xl p-5 border border-slate-200">
          <h2 className="text-lg font-black text-slate-900">
            English Summary — Terms of Service, Refund &amp; Privacy Policy
          </h2>
          <p>
            <strong>Service Description (SaaS Only):</strong> Aqar Makhraj Oman (<code>aqarmakhraj.com/om</code>) is a
            cloud-based Software-as-a-Service (SaaS) GIS utility designed for licensed agencies in Muscat, Oman. The
            software converts UTM Zone 40N survey coordinates (Krooki) into interactive satellite polygons and generates
            hosted map portfolio pages. We strictly provide digital mapping software tools; we do not act as a real
            estate broker, escrow agent, or party to any property transaction.
          </p>
          <p>
            <strong>Subscriptions &amp; 7-Day Refund Policy:</strong> Monthly software subscriptions (Pro at $49/month
            and Agency at $99/month) are billed securely via Lemon Squeezy. Customers may cancel anytime from their
            billing portal to stop future renewals. We offer a <strong>7-day full refund guarantee</strong> on initial
            subscriptions if the software does not meet your expectations.
          </p>
          <p>
            <strong>Privacy &amp; Support Contact:</strong> Uploaded survey images are processed solely to extract map
            coordinates. Payment details are handled exclusively by our payment processor. For billing, cancellation,
            or refund requests, contact our support team at{' '}
            <a href="mailto:info@aqarmakhraj.com" className="!text-emerald-800 font-extrabold underline">
              info@aqarmakhraj.com
            </a>.
          </p>
        </section>
      </div>
    </main>
  );
}
