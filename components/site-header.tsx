'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import { Logo } from './Logo';

const NAV_ITEMS = [
  { href: '/', label: 'Overview' },
  { href: '/#how-it-works', label: 'How it works' },
  { href: '/verify', label: 'Verify Proof' },
  { href: '/audit', label: 'Audit Log' },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#0A0A0A]/95 backdrop-blur-sm">
      <div className="max-w-6xl mx-auto px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Logo */}
        <Link
          href="/"
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316]/35 rounded-md shrink-0"
        >
          <Logo size="sm" />
        </Link>

        {/* Zone 2: 4 concise single-line nav links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Primary">
          {NAV_ITEMS.map((item) => {
            const active = item.href === '/' ? pathname === '/' : pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316]/35 rounded-sm ${
                  active
                    ? 'text-[#F5F5F5] border-[#F97316]'
                    : 'text-[#A3A3A3] border-transparent hover:text-[#F5F5F5] hover:border-white/25'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            href="/create"
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors duration-200 bg-[#F97316] text-[#050505] hover:bg-[#EA580C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316]/35 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A0A0A]"
          >
            Create Income Proof
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-white/[0.1] bg-[#121212] text-[#F5F5F5] hover:border-[#F97316]/60 transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" strokeWidth={1.5} /> : <Menu className="w-5 h-5" strokeWidth={1.5} />}
          </button>
        </div>
      </div>

      {/* Mobile menu panel */}
      {mobileOpen && (
        <div className="md:hidden border-t border-white/[0.08] bg-[#0A0A0A] px-6 py-4 space-y-1">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="block py-2.5 text-sm font-medium text-[#D4D4D4] hover:text-[#F97316] border-b border-white/[0.06] last:border-b-0 transition-colors"
            >
              {item.label}
            </Link>
          ))}
          <Link
            href="/create"
            onClick={() => setMobileOpen(false)}
            className="mt-3 block text-center w-full py-2.5 px-4 text-sm font-semibold rounded-lg bg-[#F97316] text-[#050505] hover:bg-[#EA580C] transition-colors"
          >
            Create Income Proof
          </Link>
        </div>
      )}
    </header>
  );
}
