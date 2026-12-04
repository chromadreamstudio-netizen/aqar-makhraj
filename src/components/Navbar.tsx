'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';

const NAV_LINKS = [
  { href: '/explore', label: 'خريطة البصرة' },
  { href: '/services', label: 'إنهاءات وطاقة' },
  { href: '/services/snagging', label: 'الفحص الهندسي' },
  { href: '/verify', label: 'شبكة الثقة' },
  { href: '/ai-advisor', label: 'مؤشر الأسعار' },
  { href: '/pricing', label: 'الباقات' },
];

export default function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <nav className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-sm" dir="rtl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link href="/" className="flex items-center gap-2.5 group">
            <img
              src="/brand-logo.png"
              alt="شعار عقار مخرج"
              className="h-11 w-auto object-contain group-hover:scale-105 transition"
            />
            <div className="leading-tight">
              <div className="font-black text-slate-900 text-base sm:text-lg tracking-tight">
                عقار <span className="text-emerald-600">مخرج</span>
              </div>
              <div className="text-[11px] font-bold text-slate-500">
                المرجع الجريء لعقار البصرة والعراق
              </div>
            </div>
          </Link>

          <div className="hidden lg:flex items-center gap-1">
            {NAV_LINKS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3 py-2 rounded-xl text-sm font-extrabold transition whitespace-nowrap ${
                    active
                      ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                      : item.href === '/services/snagging'
                      ? 'text-amber-800 bg-amber-50/70 hover:bg-amber-100'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/add"
              className="hidden sm:inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs sm:text-sm px-4 py-2.5 rounded-xl shadow-sm transition whitespace-nowrap"
            >
              <span>+ اعرض عقارك مجاناً</span>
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

      {open && (
        <div className="lg:hidden bg-white border-t border-slate-100 px-4 py-4 space-y-1.5 shadow-xl">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className={`block px-4 py-3 rounded-xl font-extrabold text-sm ${
                pathname === item.href
                  ? 'bg-emerald-50 text-emerald-700'
                  : item.href === '/services/snagging'
                  ? 'bg-amber-50 text-amber-900 border border-amber-200'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              {item.href === '/services/snagging' ? '📐 الفحص الهندسي قبل الشراء (جديد)' : item.label}
            </Link>
          ))}
          <Link
            href="/swap"
            onClick={() => setOpen(false)}
            className="block px-4 py-3 rounded-xl font-extrabold text-sm text-slate-700 hover:bg-slate-50"
          >
            🔄 المراوس الذكي السري
          </Link>
          <Link
            href="/opportunities"
            onClick={() => setOpen(false)}
            className="block px-4 py-3 rounded-xl font-extrabold text-sm text-slate-700 hover:bg-slate-50"
          >
            ⚡ فرص التنازل والأقساط
          </Link>
          <Link
            href="/b2b"
            onClick={() => setOpen(false)}
            className="block px-4 py-3 rounded-xl font-extrabold text-sm text-slate-700 hover:bg-slate-50"
          >
            🏢 بوابة الشركاء والمطورين B2B
          </Link>
          <Link
            href="/add"
            onClick={() => setOpen(false)}
            className="block text-center mt-2 bg-emerald-600 text-white px-4 py-3 rounded-xl font-black text-sm"
          >
            + اعرض عقارك أو شقتك مجاناً
          </Link>
        </div>
      )}
    </nav>
  );
}