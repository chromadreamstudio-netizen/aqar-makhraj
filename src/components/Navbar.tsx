'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';

const NAV_LINKS = [
  { href: '/explore', label: 'خريطة البصرة' },
  { href: '/verify', label: 'شبكة الثقة ' },
  { href: '/ai-advisor', label: 'مؤشر الأسعار' },
  { href: '/services', label: 'تشطيب وطاقة' },
  { href: '/pricing', label: 'الباقات والأسعار' },
];

export default function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <nav className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-600 to-slate-900 flex items-center justify-center text-amber-400 font-black text-lg shadow-sm group-hover:scale-105 transition">
              م
            </div>
            <div className="leading-tight">
              <div className="font-black text-slate-900 text-base sm:text-lg tracking-tight">
                عقار <span className="text-emerald-600">مخرج</span>
              </div>
              <div className="text-[11px] font-bold text-slate-500">
                المرجع الجريء لعقار البصرة والعراق
              </div>
            </div>
          </Link>

          <div className="hidden md:flex items-center gap-1.5">
            {NAV_LINKS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3.5 py-2 rounded-xl text-sm font-extrabold transition ${
                    active
                      ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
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
              className="hidden sm:inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs sm:text-sm px-4 py-2.5 rounded-xl shadow-sm transition"
            >
              <span>+ اعرض عقارك مجانا</span>
            </Link>
            <button
              type="button"
              onClick={() => setOpen(!open)}
              aria-label="القائمة"
              className="md:hidden w-10 h-10 rounded-xl border border-slate-200 flex items-center justify-center text-slate-700 font-black text-lg hover:bg-slate-50"
            >
              {open ? '' : ''}
            </button>
          </div>
        </div>
      </div>

      {open && (
        <div className="md:hidden bg-white border-t border-slate-100 px-4 py-4 space-y-1.5 shadow-xl">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className={`block px-4 py-3 rounded-xl font-extrabold text-sm ${
                pathname === item.href
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              {item.label}
            </Link>
          ))}
          <Link
            href="/swap"
            onClick={() => setOpen(false)}
            className="block px-4 py-3 rounded-xl font-extrabold text-sm text-slate-700 hover:bg-slate-50"
          >
            المراوس الذكي السري 
          </Link>
          <Link
            href="/opportunities"
            onClick={() => setOpen(false)}
            className="block px-4 py-3 rounded-xl font-extrabold text-sm text-slate-700 hover:bg-slate-50"
          >
            فرص التنازل والأقساط
          </Link>
          <Link
            href="/b2b"
            onClick={() => setOpen(false)}
            className="block px-4 py-3 rounded-xl font-extrabold text-sm text-slate-700 hover:bg-slate-50"
          >
            بوابة الشركاء والمطورين B2B
          </Link>
          <Link
            href="/add"
            onClick={() => setOpen(false)}
            className="block text-center mt-2 bg-emerald-600 text-white px-4 py-3 rounded-xl font-black text-sm"
          >
            + اعرض عقارك أو شقتك مجانا
          </Link>
        </div>
      )}
    </nav>
  );
}