import { Suspense } from 'react';
import { VerifyWorkbench } from '@/components/verify-workbench';

export default function VerifyPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12">
      <div className="max-w-2xl mx-auto text-center mb-8">
        <p className="font-mono-tabular text-xs font-medium uppercase tracking-[0.14em] text-[#F97316]">
          Verify Proof
        </p>
        <h1 className="mt-2 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#F5F5F5]">
          Verify an income attestation independently.
        </h1>
        <p className="mt-2 text-sm text-[#A3A3A3] leading-relaxed">
          Paste a signed Primus zkTLS proof JSON, upload a file, or open a shared verification link
          to check cryptographic authenticity and tamper integrity.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="max-w-3xl mx-auto rounded-xl border border-white/[0.08] bg-[#121212] p-8 text-sm text-[#A3A3A3]">
            Loading verifier…
          </div>
        }
      >
        <VerifyWorkbench />
      </Suspense>
    </div>
  );
}
