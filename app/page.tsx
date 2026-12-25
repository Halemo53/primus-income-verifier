import Link from 'next/link';
import { ArrowRight, Check, Lock, ShieldCheck, X } from 'lucide-react';
import { LogoMark } from '@/components/Logo';

const PROBLEMS = [
  {
    index: '01',
    title: 'Payslips leak everything',
    body: 'Submitting a PDF pay stub exposes your exact salary, tax withholdings, home address, employee number, and employer name—far more than any threshold check requires.',
  },
  {
    index: '02',
    title: 'Bank exports expose spending',
    body: 'Full bank statements reveal balances, merchants, transfers, and medical or personal payments just to answer one binary question about monthly income.',
  },
  {
    index: '03',
    title: 'PDFs are trivial to alter',
    body: 'Static documents carry no cryptographic origin proof. Verifiers waste days on manual callbacks while applicants wait on housing, credit, or visa decisions.',
  },
];

const WORKFLOW_STEPS = [
  {
    num: '01',
    title: 'Select source & threshold',
    body: 'Pick an allowlisted payroll or open-banking provider, choose Monthly Salary or Annual Income, and select the tier you want to prove—plus an optional recipient EVM address.',
  },
  {
    num: '02',
    title: 'Evaluate inside Primus zkTLS',
    body: 'The server calls the allowlisted TLS endpoint, parses only $.monthlyIncomeUSD or $.annualIncomeUSD via parsePath, checks income >= threshold, and discards the raw value.',
  },
  {
    num: '03',
    title: 'Share or anchor proof hash',
    body: 'Receive a signed attestation card with a redacted user ID and canonical SHA-256 hash. Share a direct verification link or anchor the hash on BNB Chain Testnet.',
  },
];

const STAYS_PRIVATE = [
  'Exact gross and net salary figures',
  'PDF payslips, W-2s, and tax filings',
  'Bank account balances and transactions',
  'Employer name, address, and payroll ID',
  'Masked server-side Bearer / API tokens',
];

const WHAT_IS_PROVEN = [
  'Redacted user identifier & SHA-256 commitment',
  'Income threshold satisfied (true / false)',
  'Proof mode (Monthly Salary or Annual Income)',
  'Allowlisted source domain & parsePath predicate',
  'Signed timestamp, proof hash & optional BNB anchor',
];

export default function LandingPage() {
  return (
    <div className="w-full bg-[#050505] text-[#F5F5F5]">
      {/* Editorial Hero */}
      <section className="max-w-6xl mx-auto px-6 lg:px-8 pt-16 pb-20 lg:pt-24 lg:pb-28">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
          <div className="lg:col-span-7 space-y-6">
            <p className="font-mono-tabular text-xs font-medium uppercase tracking-[0.16em] text-[#F97316]">
              PRIMUS zkTLS · PROOF OF INCOME
            </p>
            <h1 className="font-display text-[clamp(2.25rem,4.4vw,3.75rem)] leading-[1.06] font-semibold tracking-tight text-[#F5F5F5]">
              Prove your income meets a threshold. Without exposing your payslip.
            </h1>
            <p className="text-base sm:text-lg leading-relaxed text-[#A3A3A3] max-w-2xl">
              Generate a tamper-evident cryptographic attestation for rental applications, consumer
              credit, or visa checks. Verify the minimum tier while keeping your exact salary,
              employer, and bank records strictly private.
            </p>

            <div className="pt-4 flex flex-wrap items-center gap-4">
              <Link
                href="/create"
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold rounded-lg bg-[#F97316] text-[#050505] hover:bg-[#EA580C] transition-colors duration-200 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316]/35 focus-visible:ring-offset-2 focus-visible:ring-offset-[#050505]"
              >
                Create Income Proof
                <ArrowRight className="w-4 h-4" strokeWidth={2} />
              </Link>
              <Link
                href="/verify"
                className="inline-flex items-center justify-center px-6 py-3 text-sm font-medium rounded-lg border border-white/[0.16] bg-[#121212] text-[#F5F5F5] hover:border-[#F97316]/60 hover:bg-[#161616] transition-colors duration-200 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316]/35"
              >
                Verify a proof
              </Link>
            </div>
          </div>

          {/* Right: Flat Dark Proof Card Mockup */}
          <div className="lg:col-span-5">
            <div className="rounded-xl border border-white/[0.1] bg-[#121212] overflow-hidden">
              <div className="px-6 py-4 border-b border-white/[0.08] bg-[#161616] flex items-center justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  <LogoMark size={26} />
                  <div>
                    <p className="font-display text-xs font-semibold text-[#F5F5F5]">
                      Primus <span className="text-[#F97316]">Income</span>
                    </p>
                    <p className="font-mono-tabular text-[10px] text-[#A3A3A3]">
                      zkTLS Certificate
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#F97316]/[0.12] border border-[#F97316]/30 text-[11px] font-medium text-[#FDBA74] whitespace-nowrap">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#F97316]" strokeWidth={1.75} />
                  Verified Tier
                </span>
              </div>

              <div className="p-6 space-y-5">
                <div className="flex items-baseline justify-between gap-4 pb-4 border-b border-white/[0.08]">
                  <div>
                    <p className="text-xs text-[#A3A3A3]">Threshold Satisfied</p>
                    <p className="mt-1 font-mono-tabular text-2xl font-semibold text-[#F5F5F5]">
                      ≥ $5,000 <span className="text-sm font-normal text-[#A3A3A3]">/ mo</span>
                    </p>
                  </div>
                  <span className="font-mono-tabular text-xs font-medium text-[#F97316]">
                    Monthly Salary
                  </span>
                </div>

                <dl className="grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <dt className="text-[#A3A3A3]">Redacted User ID</dt>
                    <dd className="mt-1 font-mono-tabular font-medium text-[#F5F5F5]">
                      EMP-•••12
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#A3A3A3]">Raw Salary</dt>
                    <dd className="mt-1 inline-flex items-center gap-1 text-[#A3A3A3]">
                      <Lock className="w-3 h-3 text-[#F97316]" strokeWidth={1.75} />
                      Withheld
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#A3A3A3]">Parse Path</dt>
                    <dd className="mt-1 font-mono-tabular text-[#D4D4D4]">
                      $.monthlyIncomeUSD
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#A3A3A3]">Registry</dt>
                    <dd className="mt-1 font-mono-tabular text-[#FDBA74]">
                      BNB Testnet (0x61)
                    </dd>
                  </div>
                </dl>

                <div className="pt-4 border-t border-white/[0.08]">
                  <p className="text-[11px] text-[#A3A3A3]">Canonical Proof Hash (SHA-256)</p>
                  <p className="mt-1 font-mono-tabular text-xs text-[#F5F5F5] break-all">
                    0x94c2f81b3e7a04d5c92b…e8104a7d
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Problem Section: 3 columns with thin top borders */}
      <section className="border-t border-white/[0.08] bg-[#0A0A0A]">
        <div className="max-w-6xl mx-auto px-6 lg:px-8 py-20 lg:py-24">
          <div className="max-w-2xl">
            <p className="font-mono-tabular text-xs font-medium uppercase tracking-[0.14em] text-[#F97316]">
              The Problem
            </p>
            <h2 className="mt-3 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#F5F5F5]">
              Income checks should not expose your full financial life.
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-8">
            {PROBLEMS.map((item) => (
              <div key={item.index} className="pt-6 border-t border-white/[0.14]">
                <p className="font-mono-tabular text-xs text-[#F97316]">{item.index}</p>
                <h3 className="mt-2 font-display text-lg font-semibold text-[#F5F5F5]">
                  {item.title}
                </h3>
                <p className="mt-2.5 text-sm text-[#A3A3A3] leading-relaxed">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works: 3 numbered steps */}
      <section id="how-it-works" className="border-t border-white/[0.08] bg-[#050505]">
        <div className="max-w-6xl mx-auto px-6 lg:px-8 py-20 lg:py-24">
          <div className="max-w-2xl">
            <p className="font-mono-tabular text-xs font-medium uppercase tracking-[0.14em] text-[#F97316]">
              How It Works
            </p>
            <h2 className="mt-3 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#F5F5F5]">
              From allowlisted payroll API to verifiable proof in three steps.
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
            {WORKFLOW_STEPS.map((step) => (
              <div
                key={step.num}
                className="rounded-xl border border-white/[0.08] bg-[#121212] p-7 flex flex-col justify-between gap-4"
              >
                <div>
                  <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#F97316]/[0.12] border border-[#F97316]/30 font-mono-tabular text-sm font-semibold text-[#F97316]">
                    {step.num}
                  </span>
                  <h3 className="mt-5 font-display text-lg font-semibold text-[#F5F5F5]">
                    {step.title}
                  </h3>
                  <p className="mt-2.5 text-sm text-[#A3A3A3] leading-relaxed">{step.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Privacy Breakdown: Stays Private vs What Is Proven */}
      <section className="border-t border-white/[0.08] bg-[#0A0A0A]">
        <div className="max-w-6xl mx-auto px-6 lg:px-8 py-20 lg:py-24">
          <div className="max-w-2xl mb-12">
            <p className="font-mono-tabular text-xs font-medium uppercase tracking-[0.14em] text-[#F97316]">
              Privacy Architecture
            </p>
            <h2 className="mt-3 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#F5F5F5]">
              Strict selective disclosure by design.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-xl border border-white/[0.08] bg-[#121212] p-7">
              <h3 className="font-display text-lg font-semibold text-[#F5F5F5] pb-4 border-b border-white/[0.08]">
                Stays Private
              </h3>
              <ul className="mt-5 space-y-3.5 text-sm text-[#A3A3A3]">
                {STAYS_PRIVATE.map((line) => (
                  <li key={line} className="flex items-start gap-2.5">
                    <X className="w-4 h-4 text-[#737373] shrink-0 mt-0.5" strokeWidth={1.75} />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-[#F97316]/30 bg-[#121212] p-7">
              <h3 className="font-display text-lg font-semibold text-[#F5F5F5] pb-4 border-b border-white/[0.08]">
                What Is Proven
              </h3>
              <ul className="mt-5 space-y-3.5 text-sm text-[#F5F5F5]">
                {WHAT_IS_PROVEN.map((line) => (
                  <li key={line} className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#F97316] shrink-0 mt-0.5" strokeWidth={2} />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Final Dark CTA Band */}
      <section className="border-t border-white/[0.08] bg-[#050505]">
        <div className="max-w-6xl mx-auto px-6 lg:px-8 py-20 lg:py-24">
          <div className="rounded-xl border border-white/[0.1] bg-[#121212] p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
            <div className="max-w-2xl">
              <p className="font-mono-tabular text-xs font-medium uppercase tracking-[0.14em] text-[#F97316]">
                Ready to verify
              </p>
              <h2 className="mt-2.5 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#F5F5F5]">
                Issue a privacy-preserving income proof in seconds.
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[#A3A3A3] leading-relaxed">
                Test instantly with the Demo Payroll Sandbox or connect an allowlisted payroll
                provider with masked server-side credentials.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                href="/create"
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold rounded-lg bg-[#F97316] text-[#050505] hover:bg-[#EA580C] transition-colors whitespace-nowrap"
              >
                Create Income Proof
                <ArrowRight className="w-4 h-4" strokeWidth={2} />
              </Link>
              <Link
                href="/audit"
                className="inline-flex items-center justify-center px-5 py-3 text-sm font-medium rounded-lg border border-white/[0.14] text-[#F5F5F5] hover:bg-white/[0.04] transition-colors whitespace-nowrap"
              >
                View Audit Log
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
