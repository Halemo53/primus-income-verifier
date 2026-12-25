'use client';

import React, { useEffect, useState } from 'react';
import { Info } from 'lucide-react';

interface RuntimeStatus {
  mockPrimus: boolean;
  mockChain: boolean;
}

export function MockBanner() {
  const [status, setStatus] = useState<RuntimeStatus | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/status')
      .then((res) => res.json())
      .then((data: RuntimeStatus) => {
        if (active) setStatus(data);
      })
      .catch(() => {
        // Silent fallback: leave banner hidden if status endpoint fails
      });
    return () => {
      active = false;
    };
  }, []);

  if (!status || (!status.mockPrimus && !status.mockChain)) {
    return null;
  }

  const modes: string[] = [];
  if (status.mockPrimus) modes.push('Demo zkTLS Attestation');
  if (status.mockChain) modes.push('Simulated BNB Testnet Registry');

  return (
    <div
      role="status"
      className="border-b border-[#F97316]/25 bg-[#F97316]/[0.08] px-4 sm:px-6 lg:px-8 py-2.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <p className="inline-flex items-center gap-2 text-[#FDBA74]">
          <Info className="w-3.5 h-3.5 text-[#F97316] shrink-0" strokeWidth={1.75} />
          <span>
            <strong className="font-semibold text-[#F5F5F5]">Demo Mode Active:</strong>{' '}
            Running with {modes.join(' · ')}. Set server-side credentials to switch to live MPC &amp; on-chain writes.
          </span>
        </p>
        <span className="font-mono-tabular text-[11px] text-[#F97316] uppercase tracking-wider whitespace-nowrap">
          BNB Testnet · 0x61
        </span>
      </div>
    </div>
  );
}
