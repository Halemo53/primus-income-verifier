import { AuditTable } from '@/components/audit-table';

export default function AuditPage() {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12">
      <div className="max-w-2xl mb-8">
        <p className="font-mono-tabular text-xs font-medium uppercase tracking-[0.14em] text-[#F97316]">
          Audit Log
        </p>
        <h1 className="mt-2 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#F5F5F5]">
          Local attestation history.
        </h1>
        <p className="mt-2 text-sm text-[#A3A3A3] leading-relaxed">
          Browse, filter, export, and inspect proofs saved in this browser&apos;s localStorage. Raw
          salaries, payslips, and API tokens are never stored here.
        </p>
      </div>

      <AuditTable />
    </div>
  );
}
