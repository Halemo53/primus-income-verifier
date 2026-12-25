'use client';

import React, { useState } from 'react';
import { X, Copy, Check, Download } from 'lucide-react';
import { INCOME_PROOF_REGISTRY_SOL } from '@/lib/contract-source';

interface ContractDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function ContractDrawer({ open, onClose }: ContractDrawerProps) {
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(INCOME_PROOF_REGISTRY_SOL);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    const blob = new Blob([INCOME_PROOF_REGISTRY_SOL], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'IncomeProofRegistry.sol';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-end bg-black/75"
      role="dialog"
      aria-modal="true"
      aria-labelledby="contract-drawer-title"
    >
      <div className="w-full max-w-2xl h-full bg-[#0A0A0A] border-l border-white/[0.08] flex flex-col">
        <div className="px-6 py-5 border-b border-white/[0.08] flex items-start justify-between gap-4">
          <div>
            <h2 id="contract-drawer-title" className="text-lg font-semibold text-[#F5F5F5]">
              IncomeProofRegistry.sol
            </h2>
            <p className="mt-1 text-xs text-[#A3A3A3]">
              Solidity ^0.8.20 · BNB Smart Chain Testnet (chainId 0x61 / 97) · Stores hashes only
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close contract viewer"
            className="p-2 rounded-lg text-[#A3A3A3] hover:text-[#F5F5F5] hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        <div className="px-6 py-3 border-b border-white/[0.08] bg-[#121212] flex flex-wrap items-center justify-between gap-4">
          <p className="text-xs text-[#A3A3A3]">
            Zero payslips, salaries, or employer identifiers are ever written on-chain.
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-white/[0.12] bg-[#0A0A0A] text-[#F5F5F5] hover:bg-white/[0.06] transition-colors cursor-pointer"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-[#F97316]" strokeWidth={1.75} />
              ) : (
                <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
              )}
              {copied ? 'Copied' : 'Copy'}
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-[#F97316] text-[#050505] hover:bg-[#EA580C] transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" strokeWidth={1.75} />
              Download .sol
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto p-6 bg-[#050505]">
          <pre className="font-mono-tabular text-xs leading-relaxed text-[#D4D4D4] whitespace-pre">
            {INCOME_PROOF_REGISTRY_SOL}
          </pre>
        </div>
      </div>
    </div>
  );
}
