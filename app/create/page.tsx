import { Suspense } from 'react';
import { CreateProofWizard } from '@/components/create-proof-wizard';

export default function CreateProofPage() {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12">
      <div className="max-w-2xl mb-8">
        <p className="font-mono-tabular text-xs font-medium uppercase tracking-[0.14em] text-[#F97316]">
          Create Proof
        </p>
        <h1 className="mt-2 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#F5F5F5]">
          Generate a privacy-preserving income proof.
        </h1>
        <p className="mt-2 text-sm text-[#A3A3A3] leading-relaxed">
          Configure your threshold tier and income provider. Only the parsed income field is
          evaluated inside Primus zkTLS; your raw salary and credentials stay private.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="rounded-xl border border-white/[0.08] bg-[#121212] p-8 text-sm text-[#A3A3A3]">
            Loading proof builder…
          </div>
        }
      >
        <CreateProofWizard />
      </Suspense>
    </div>
  );
}
