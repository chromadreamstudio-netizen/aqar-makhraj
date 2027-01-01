'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';

const OM_WHATSAPP_URL =
  'https://wa.me/905363191820?text=' +
  encodeURIComponent('السلام عليكم أنا صاحب مكتب عقاري في مسقط وأرغب في تفعيل خريطة المكتب ومحول الكروكي الذكي.');

export default function MuscatNavbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const links = [
    { href: '/om', label: 'محول الكروكي الذكي' },
    { href: '/om/office/muscat-demo', label: 'نموذج مكتب حي' },
    { href: '/om#pricing', label: 'باقات المكاتب' },
    { href: '/om/manage', label: 'لوحة المكتب' },
  ];

  return (
    <nav
      className="sticky top-0 z-50 bg-slate-950/95 backdrop-blur-md border-b border-slate-800 text-white shadow-lg"
      dir="rtl"
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-2">
          <Link href="/om" className="flex items-center gap-2.5 min-w-0">
            <img
              src="/brand-logo.png"
              alt="عقار مخرج عمان"
              className="h-9 w-auto object-contain rounded-lg bg-white/10 p-1 shrink-0"
            />
            <div className="leading-tight truncate">
              <div className="font-black text-white text-sm sm:text-base flex items-center gap-1.5">
                <span>عقار مخرج</span>
                <span className="text-[11px] font-black bg-amber-400/20 text-amber-300 border border-amber-400/30 px-2 py-0.5 rounded-full">
                   عمان
                </span>
              </div>
              <div className="text-[10px] sm:text-[11px] text-slate-400 font-bold truncate">
                محول الكروكي الذكي وخرائط مكاتب مسقط
              </div>
            </div>
          </Link>

          <div className="hidden md:flex items-center gap-1">
            {links.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3.5 py-2 rounded-xl text-sm font-extrabold transition ${
                    active
                      ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-xs font-extrabold text-slate-300 hover:text-white bg-slate-800/90 hover:bg-slate-700 border border-slate-700 px-3 py-2 rounded-xl transition whitespace-nowrap"
            >
              <span></span>
              <span className="hidden sm:inline">بوابة البصرة</span>
              <span className="sm:hidden">البصرة</span>
            </Link>

            <a
              href={OM_WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs sm:text-sm px-3.5 py-2 rounded-xl shadow transition whitespace-nowrap"
            >
              <span>تفعيل مكتبك</span>
            </a>

            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-label="القائمة"
              className="md:hidden w-9 h-9 rounded-xl border border-slate-700 bg-slate-900 flex items-center justify-center text-white"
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
        <div className="md:hidden bg-slate-900 border-t border-slate-800 px-4 py-3 space-y-2">
          {links.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className="block px-3.5 py-2.5 rounded-xl text-sm font-extrabold text-slate-200 hover:bg-slate-800"
            >
              {item.label}
            </Link>
          ))}
        </div>
      )}
    </nav>
  );
}
