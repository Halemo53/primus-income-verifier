'use client';

import React from 'react';
import { Check, Loader2 } from 'lucide-react';

interface AttestFlowProps {
  currentStep: number;
  stages: string[];
}

export function AttestFlow({ currentStep, stages }: AttestFlowProps) {
  return (
    <div className="rounded-xl border border-white/[0.08] bg-[#121212] p-6">
      <p className="font-mono-tabular text-[11px] font-medium uppercase tracking-[0.14em] text-[#F97316]">
        Attestation in Progress
      </p>
      <h3 className="mt-1.5 font-display text-lg font-semibold text-[#F5F5F5]">
        Evaluating threshold inside Primus zkTLS
      </h3>

      <ol className="mt-6 space-y-5">
        {stages.map((label, idx) => {
          const completed = idx < currentStep;
          const active = idx === currentStep;
          return (
            <li key={label} className="flex items-start gap-3.5">
              <div
                className={`mt-0.5 w-6 h-6 rounded-full flex items-center justify-center shrink-0 border transition-colors ${
                  completed
                    ? 'bg-[#F97316] border-[#F97316] text-[#050505]'
                    : active
                      ? 'bg-[#F97316]/[0.15] border-[#F97316] text-[#F97316]'
                      : 'bg-[#161616] border-white/[0.12] text-[#737373]'
                }`}
              >
                {completed ? (
                  <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                ) : active ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={2} />
                ) : (
                  <span className="font-mono-tabular text-[10px]">{idx + 1}</span>
                )}
              </div>
              <div>
                <p
                  className={`text-sm font-medium ${
                    completed || active ? 'text-[#F5F5F5]' : 'text-[#737373]'
                  }`}
                >
                  {label}
                </p>
                <p className="mt-0.5 text-xs text-[#A3A3A3]">
                  {completed
                    ? 'Completed'
                    : active
                      ? 'Processing…'
                      : 'Waiting'}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
