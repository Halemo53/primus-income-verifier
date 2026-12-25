'use client';

import React from 'react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  showSubtext?: boolean;
  className?: string;
}

const SIZE_MAP = {
  sm: { icon: 28, title: 'text-sm', sub: 'text-[9px]' },
  md: { icon: 36, title: 'text-base', sub: 'text-[10px]' },
  lg: { icon: 42, title: 'text-lg', sub: 'text-[10px]' },
};

export function LogoMark({ size = 32, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <rect
        x="1.5"
        y="1.5"
        width="37"
        height="37"
        rx="9.5"
        fill="#0A0A0A"
        stroke="#F97316"
        strokeWidth="1.75"
      />
      <rect x="9.5" y="22" width="4.5" height="9" rx="1.5" fill="#F97316" fillOpacity="0.55" />
      <rect x="16.5" y="16" width="4.5" height="15" rx="1.5" fill="#F97316" fillOpacity="0.8" />
      <rect x="23.5" y="11" width="4.5" height="20" rx="1.5" fill="#F97316" />
      <path
        d="M26.2 10.5L29.1 13.4L34.2 7.8"
        stroke="#FDBA74"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Logo({
  size = 'md',
  showWordmark = true,
  showSubtext = true,
  className = '',
}: LogoProps) {
  const cfg = SIZE_MAP[size];

  return (
    <span className={`inline-flex items-center gap-2.5 shrink-0 ${className}`}>
      <LogoMark size={cfg.icon} />
      {showWordmark && (
        <span className="flex flex-col leading-none">
          <span
            className={`font-display ${cfg.title} font-semibold tracking-tight text-[#F5F5F5] whitespace-nowrap`}
          >
            Primus <span className="text-[#F97316]">Income</span>
          </span>
          {showSubtext && (
            <span
              className={`font-mono-tabular ${cfg.sub} font-medium uppercase tracking-[0.14em] text-[#A3A3A3] mt-1 whitespace-nowrap`}
            >
              PROOF OF INCOME
            </span>
          )}
        </span>
      )}
    </span>
  );
}
