'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { FileCode2 } from 'lucide-react';
import { Logo } from './Logo';
import { ContractDrawer } from './contract-drawer';

export function SiteFooter() {
  const [contractOpen, setContractOpen] = useState(false);

  return (
    <>
      <footer className="border-t border-white/[0.08] bg-[#0A0A0A] mt-auto">
        <div className="max-w-6xl mx-auto px-6 lg:px-8 py-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="space-y-2.5">
            <Link href="/" className="inline-block">
              <Logo size="sm" />
            </Link>
            <p className="text-xs text-[#A3A3A3]">
              Powered by Primus zkTLS · Demo &amp; BNB Chain Testnet environment — do not submit live banking credentials in sandbox mode.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-[#A3A3A3]">
            <Link href="/" className="hover:text-[#F5F5F5] transition-colors whitespace-nowrap">
              Overview
            </Link>
            <Link href="/create" className="hover:text-[#F5F5F5] transition-colors whitespace-nowrap">
              Create Proof
            </Link>
            <Link href="/verify" className="hover:text-[#F5F5F5] transition-colors whitespace-nowrap">
              Verify Proof
            </Link>
            <Link href="/audit" className="hover:text-[#F5F5F5] transition-colors whitespace-nowrap">
              Audit Log
            </Link>
            <button
              type="button"
              onClick={() => setContractOpen(true)}
              className="inline-flex items-center gap-1.5 hover:text-[#F97316] transition-colors whitespace-nowrap cursor-pointer"
            >
              <FileCode2 className="w-3.5 h-3.5" strokeWidth={1.5} />
              IncomeProofRegistry.sol
            </button>
          </div>
        </div>
      </footer>

      <ContractDrawer open={contractOpen} onClose={() => setContractOpen(false)} />
    </>
  );
}
