'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const NAV_LINKS = [
  { href: '/ai-advisor', label: 'أسعار البصرة' },
  { href: '/services', label: 'شركات التشطيب والطاقة' },
  { href: '/explore', label: 'خريطة البصرة' },
  { href: '/b2b', label: 'للشركات' },
];

export default function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <nav className="bg-white/95 backdrop-blur-md shadow-sm sticky top-0 z-50 border-b border-slate-100" dir="rtl">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-20 items-center">
          <Link href="/" className="flex-shrink-0 flex items-center py-1">
            <div className="relative w-36 h-14 sm:w-44 sm:h-16 overflow-hidden flex items-center">
              <Image
                src="/logo.png"
                alt="عقار مخرج البصرة"
                fill
                sizes="(max-width: 640px) 144px, 176px"
                className="object-contain object-right scale-125"
                priority
              />
            </div>
          </Link>

          <div className="hidden md:flex items-center gap-7 text-sm">
            {NAV_LINKS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`font-extrabold transition-colors ${
                    active ? 'text-emerald-600' : 'text-slate-700 hover:text-emerald-600'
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
              className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 sm:px-5 py-2.5 rounded-xl font-extrabold text-xs sm:text-sm shadow-md transition-all"
            >
              + اعرض عقارك مجاناً
            </Link>
            <button
              type="button"
              onClick={() => setOpen(!open)}
              className="md:hidden p-2.5 rounded-xl bg-slate-100 text-slate-700 font-bold text-sm"
              aria-label="القائمة"
            >
              {open ? '✕' : '☰'}
            </button>
          </div>
        </div>
      </div>

      {open && (
        <div className="md:hidden bg-white border-t border-slate-100 px-4 py-4 space-y-2 shadow-lg">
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
            المراوس الذكي
          </Link>
          <Link
            href="/opportunities"
            onClick={() => setOpen(false)}
            className="block px-4 py-3 rounded-xl font-extrabold text-sm text-slate-700 hover:bg-slate-50"
          >
            فرص التنازل والأقساط
          </Link>
        </div>
      )}
    </nav>
  );
}