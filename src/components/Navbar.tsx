'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';

const PRIMARY_LINKS = [
  { href: '/explore', label: 'خريطة البصرة' },
  { href: '/services', label: 'حاسبة البناء والمقاولات' },
  { href: '/ai-advisor', label: 'مؤشر الأسعار' },
  { href: '/verify', label: 'شبكة الثقة' },
];

const MARKET_GAPS_LINKS = [
  {
    href: '/opportunities',
    label: 'فرص التنازل والأقساط',
    sub: 'شقق وبيوت بأسعار أقل من السوق',
  },
  {
    href: '/swap',
    label: 'المراوس الذكي السري',
    sub: 'بدّل عقارك داخل البصرة بخصوصية',
  },
  {
    href: '/group-buying',
    label: 'الشراء الجماعي للمجمعات',
    sub: 'تفاوض جماعي مع المطورين بالبصرة',
    badge: 'جديد',
  },
  {
    href: '/b2b',
    label: 'للمكاتب والمجمعات السكنية',
    sub: 'نشر مجاني 3 أشهر على خريطة البصرة',
    badge: 'مجاناً',
  },
];

export default function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [gapsOpen, setGapsOpen] = useState(false);

  const isGapActive = MARKET_GAPS_LINKS.some((item) => pathname === item.href);

  return (
    <nav
      className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-sm"
      dir="rtl"
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-2">
          {/* LOGO */}
          <Link
            href="/"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 sm:gap-2.5 group min-w-0"
          >
            <img
              src="/brand-logo.png"
              alt="شعار عقار مخرج"
              className="h-9 sm:h-11 w-auto object-contain group-hover:scale-105 transition shrink-0"
            />
            <div className="leading-tight truncate">
              <div className="font-black text-slate-900 text-sm sm:text-lg tracking-tight">
                عقار <span className="text-emerald-600">مخرج</span>
              </div>
              <div className="text-[10px] sm:text-[11px] font-bold text-slate-500 truncate">
                خريطة أحياء البصرة وحاسبة البناء
              </div>
            </div>
          </Link>

          {/* DESKTOP LINKS */}
          <div className="hidden lg:flex items-center gap-1">
            {PRIMARY_LINKS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3 py-2 rounded-xl text-sm font-extrabold transition whitespace-nowrap ${
                    active
                      ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}

            {/* DESKTOP DROPDOWN */}
            <div
              className="relative"
              onMouseEnter={() => setGapsOpen(true)}
              onMouseLeave={() => setGapsOpen(false)}
            >
              <button
                type="button"
                onClick={() => setGapsOpen((prev) => !prev)}
                className={`px-3 py-2 rounded-xl text-sm font-extrabold transition whitespace-nowrap inline-flex items-center gap-1 ${
                  isGapActive
                    ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950'
                }`}
              >
                <span>خدمات إضافية</span>
                <svg
                  className={`w-4 h-4 transition-transform ${gapsOpen ? 'rotate-180' : ''}`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2.5}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {gapsOpen && (
                <div className="absolute left-0 top-full pt-1.5 w-72 z-50">
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl p-2 space-y-1">
                    {MARKET_GAPS_LINKS.map((item) => {
                      const active = pathname === item.href;
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setGapsOpen(false)}
                          className={`block px-3.5 py-2.5 rounded-xl transition ${
                            active
                              ? 'bg-emerald-50 text-emerald-800'
                              : 'hover:bg-slate-50 text-slate-800'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-extrabold text-sm">{item.label}</span>
                            {item.badge && (
                              <span className="text-[10px] font-black bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                                {item.badge}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] font-medium text-slate-500 mt-0.5">
                            {item.sub}
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* ACTION BUTTONS */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <Link
              href="/om"
              onClick={() => setOpen(false)}
              className="inline-flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-amber-300 border border-slate-700 font-extrabold text-[11px] sm:text-xs px-2.5 sm:px-3 py-2 sm:py-2.5 rounded-xl shadow-sm transition whitespace-nowrap"
              title="بوابة مسقط  محول الكروكي وخرائط المكاتب"
            >
              <span className="text-[10px] font-black bg-amber-400/20 text-amber-300 px-1.5 py-0.5 rounded">OM</span>
              <span>مسقط</span>
            </Link>
            <Link
              href="/add"
              onClick={() => setOpen(false)}
              className="inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-[11px] sm:text-sm px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl shadow-sm transition whitespace-nowrap"
            >
              <span className="sm:hidden">+ اعرض عقارك</span>
              <span className="hidden sm:inline">+ اعرض عقارك مجاناً</span>
            </Link>

            <button
              type="button"
              onClick={() => setOpen(!open)}
              aria-label={open ? 'إغلاق القائمة' : 'فتح القائمة'}
              className="lg:hidden w-10 h-10 rounded-xl border border-slate-300 bg-slate-50 flex items-center justify-center text-slate-900 hover:bg-slate-100 active:scale-95 transition"
            >
              {open ? (
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              ) : (
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* MOBILE MENU */}
      {open && (
        <div className="lg:hidden bg-white border-t border-slate-200 shadow-2xl max-h-[82vh] overflow-y-auto">
          <div className="px-4 py-4 space-y-5">
            <div>
              <div className="text-[11px] font-black text-slate-400 mb-2 px-1">
                الخدمات الأساسية
              </div>
              <div className="grid grid-cols-2 gap-2">
                {PRIMARY_LINKS.map((item) => {
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpen(false)}
                      className={`px-3 py-3 rounded-2xl font-extrabold text-xs text-center border transition ${
                        active
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                          : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="text-[11px] font-black text-slate-400 mb-2 px-1">
                خدمات إضافية بالبصرة
              </div>
              <div className="space-y-2">
                {MARKET_GAPS_LINKS.map((item) => {
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpen(false)}
                      className={`block px-4 py-3 rounded-2xl border transition ${
                        active
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                          : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-black text-sm">{item.label}</span>
                        {item.badge && (
                          <span className="text-[10px] font-black bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                            {item.badge}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] font-medium text-slate-500 mt-0.5">
                        {item.sub}
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>

            <Link
              href="/add"
              onClick={() => setOpen(false)}
              className="block text-center bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-3.5 rounded-2xl font-black text-sm shadow-md"
            >
              + اعرض عقارك أو شقتك مجاناً (3 أشهر)
            </Link>
          </div>
        </div>
      )}
    </nav>
  );
}