'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { AlertCircle, Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import type { IncomeProofRecord, IncomeProviderPublic, ProofMode } from '@/lib/types';
import {
  formatTierLabel,
  getParsePath,
  getTiersForMode,
  isValidEvmAddress,
  redactWorkerId,
} from '@/lib/providers';
import { upsertStoredProof } from '@/lib/storage';
import { ProofResultCard } from './proof-result-card';
import { AttestFlow } from './AttestFlow';

const PROGRESS_STAGES = [
  'Connecting to allowlisted income source',
  'Extracting parsePath income field server-side',
  'Evaluating income threshold inside Primus zkTLS',
  'Signing and verifying attestation envelope',
];

export function CreateProofWizard() {
  const searchParams = useSearchParams();
  const initialModeParam = searchParams.get('mode');
  const initialTierParam = Number(searchParams.get('tier'));

  const [providers, setProviders] = useState<IncomeProviderPublic[]>([]);
  const [providersError, setProvidersError] = useState<string | null>(null);

  const [workerId, setWorkerId] = useState('EMP-88412');
  const [mode, setMode] = useState<ProofMode>(
    initialModeParam === 'annual' ? 'annual' : 'monthly'
  );
  const [selectedTier, setSelectedTier] = useState<number>(
    Number.isFinite(initialTierParam) && initialTierParam >= 100
      ? initialTierParam
      : initialModeParam === 'annual'
        ? 60000
        : 3000
  );
  const [customMode, setCustomMode] = useState(false);
  const [customThreshold, setCustomThreshold] = useState('');
  const [providerId, setProviderId] = useState('primus-demo-payroll');
  const [apiToken, setApiToken] = useState('');
  const [showToken, setShowToken] = useState(false);
  const [recipientAddress, setRecipientAddress] = useState('');
  const [demoIncomeOverride, setDemoIncomeOverride] = useState('6200');

  const [submitting, setSubmitting] = useState(false);
  const [progressStep, setProgressStep] = useState(0);
  const [formError, setFormError] = useState<string | null>(null);
  const [generatedProof, setGeneratedProof] = useState<IncomeProofRecord | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/providers')
      .then((res) => res.json())
      .then((data: { providers?: IncomeProviderPublic[] }) => {
        if (!active) return;
        const list = data.providers ?? [];
        setProviders(list);
        if (list.length > 0 && !list.some((p) => p.id === providerId)) {
          setProviderId(list[0].id);
        }
      })
      .catch(() => {
        if (active) setProvidersError('Unable to load allowlisted providers.');
      });
    return () => {
      active = false;
    };
  }, [providerId]);

  const tiers = useMemo(() => getTiersForMode(mode), [mode]);

  const activeProvider = useMemo(
    () => providers.find((p) => p.id === providerId),
    [providers, providerId]
  );

  const effectiveThreshold = customMode ? Number(customThreshold) || 0 : selectedTier;

  const parsePathPreview = activeProvider
    ? getParsePath(activeProvider, mode)
    : mode === 'monthly'
      ? '$.monthlyIncomeUSD'
      : '$.annualIncomeUSD';

  const handleModeSwitch = (nextMode: ProofMode) => {
    setMode(nextMode);
    setCustomMode(false);
    const nextTiers = getTiersForMode(nextMode);
    setSelectedTier(nextTiers[1]?.amountUSD ?? nextTiers[0].amountUSD);
    setDemoIncomeOverride(nextMode === 'monthly' ? '6200' : '74400');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (workerId.trim().length < 3) {
      setFormError('Enter at least 3 characters for the Worker / User ID.');
      return;
    }
    if (!Number.isFinite(effectiveThreshold) || effectiveThreshold < 100) {
      setFormError('Enter a valid threshold of at least $100 USD.');
      return;
    }
    if (recipientAddress.trim() && !isValidEvmAddress(recipientAddress.trim())) {
      setFormError('Recipient EVM address must start with 0x followed by 40 hex characters.');
      return;
    }
    if (activeProvider && !activeProvider.supportsDemo && apiToken.trim().length < 6) {
      setFormError(
        `Enter a server-side Bearer token for ${activeProvider.name}, or switch to Demo Payroll Sandbox.`
      );
      return;
    }

    setSubmitting(true);
    setProgressStep(0);
    const interval = window.setInterval(() => {
      setProgressStep((prev) => Math.min(prev + 1, PROGRESS_STAGES.length - 1));
    }, 320);

    try {
      const demoNumeric = Number(demoIncomeOverride);
      const response = await fetch('/api/proof/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workerId: workerId.trim(),
          mode,
          thresholdUSD: effectiveThreshold,
          tierLabel: formatTierLabel(mode, effectiveThreshold),
          providerId,
          apiToken: apiToken || undefined,
          recipientAddress: recipientAddress.trim() || undefined,
          demoIncomeUSD:
            activeProvider?.supportsDemo && Number.isFinite(demoNumeric) && demoNumeric >= 100
              ? demoNumeric
              : undefined,
        }),
      });

      const data = (await response.json()) as { proof?: IncomeProofRecord; error?: string };
      if (!response.ok || !data.proof) {
        throw new Error(data.error ?? 'Failed to generate income attestation.');
      }

      setApiToken('');
      upsertStoredProof(data.proof);
      setGeneratedProof(data.proof);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to generate proof.');
    } finally {
      window.clearInterval(interval);
      setSubmitting(false);
    }
  };

  if (generatedProof) {
    return (
      <div className="space-y-6">
        <ProofResultCard
          proof={generatedProof}
          onProofUpdated={(updated) => setGeneratedProof(updated)}
          showResetButton
          onReset={() => setGeneratedProof(null)}
        />
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left: Form */}
      <div className="lg:col-span-7 space-y-7 rounded-xl border border-white/[0.08] bg-[#121212] p-6 sm:p-8">
        {providersError && (
          <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3.5 text-sm text-red-300">
            {providersError}
          </div>
        )}

        {/* 1. Proof Mode */}
        <div className="space-y-3">
          <label className="block text-sm font-medium text-[#F5F5F5]">Proof mode</label>
          <div className="inline-flex p-1 rounded-lg bg-[#0A0A0A] border border-white/[0.08]">
            <button
              type="button"
              onClick={() => handleModeSwitch('monthly')}
              className={`px-4 py-2 text-sm font-medium rounded-md transition-colors duration-200 whitespace-nowrap cursor-pointer ${
                mode === 'monthly'
                  ? 'bg-[#F97316] text-[#050505]'
                  : 'text-[#A3A3A3] hover:text-[#F5F5F5]'
              }`}
            >
              Monthly Salary
            </button>
            <button
              type="button"
              onClick={() => handleModeSwitch('annual')}
              className={`px-4 py-2 text-sm font-medium rounded-md transition-colors duration-200 whitespace-nowrap cursor-pointer ${
                mode === 'annual'
                  ? 'bg-[#F97316] text-[#050505]'
                  : 'text-[#A3A3A3] hover:text-[#F5F5F5]'
              }`}
            >
              Annual Income
            </button>
          </div>
        </div>

        {/* 2. Threshold tier radio cards */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-4">
            <label className="text-sm font-medium text-[#F5F5F5]">
              Minimum income threshold
            </label>
            <button
              type="button"
              onClick={() => {
                setCustomMode((prev) => !prev);
                if (!customMode && !customThreshold) {
                  setCustomThreshold(String(selectedTier));
                }
              }}
              className="text-xs font-medium text-[#F97316] hover:text-[#FDBA74] cursor-pointer"
            >
              {customMode ? 'Use preset tiers' : 'Custom amount'}
            </button>
          </div>

          {!customMode ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="radiogroup">
              {tiers.map((tier) => {
                const active = selectedTier === tier.amountUSD;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setSelectedTier(tier.amountUSD)}
                    className={`p-4 rounded-lg border text-left transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316]/35 ${
                      active
                        ? 'border-[#F97316] bg-[#F97316]/[0.12]'
                        : 'border-white/[0.08] bg-[#161616] hover:border-white/[0.2]'
                    }`}
                  >
                    <p
                      className={`font-mono-tabular text-sm font-semibold ${
                        active ? 'text-[#FDBA74]' : 'text-[#F5F5F5]'
                      }`}
                    >
                      {tier.label}
                    </p>
                    <p className="mt-1 text-xs text-[#A3A3A3]">{tier.useCase}</p>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-mono-tabular text-sm text-[#A3A3A3]">
                $
              </span>
              <input
                type="number"
                min={100}
                step={100}
                value={customThreshold}
                onChange={(e) => setCustomThreshold(e.target.value)}
                placeholder={mode === 'monthly' ? '4500' : '54000'}
                className="w-full pl-8 pr-20 py-2.5 rounded-lg border border-white/[0.12] bg-[#0A0A0A] font-mono-tabular text-sm text-[#F5F5F5] focus:outline-none focus:ring-2 focus:ring-[#F97316]/35 focus:border-[#F97316]"
              />
              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-[#A3A3A3]">
                USD / {mode === 'monthly' ? 'mo' : 'yr'}
              </span>
            </div>
          )}
        </div>

        {/* 3. Worker ID */}
        <div className="space-y-2">
          <label htmlFor="worker-id" className="block text-sm font-medium text-[#F5F5F5]">
            User or worker ID
          </label>
          <input
            id="worker-id"
            type="text"
            value={workerId}
            onChange={(e) => setWorkerId(e.target.value)}
            placeholder="e.g. EMP-88412"
            autoComplete="off"
            className="w-full px-3.5 py-2.5 rounded-lg border border-white/[0.12] bg-[#0A0A0A] font-mono-tabular text-sm text-[#F5F5F5] placeholder:text-[#737373] focus:outline-none focus:ring-2 focus:ring-[#F97316]/35 focus:border-[#F97316]"
          />
          <p className="text-xs text-[#A3A3A3]">
            Redacted automatically to{' '}
            <span className="font-mono-tabular text-[#FDBA74]">{redactWorkerId(workerId)}</span>{' '}
            in the public attestation.
          </p>
        </div>

        {/* 4. Provider Select */}
        <div className="space-y-2">
          <label htmlFor="provider-select" className="block text-sm font-medium text-[#F5F5F5]">
            Income source provider
          </label>
          <select
            id="provider-select"
            value={providerId}
            onChange={(e) => setProviderId(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg border border-white/[0.12] bg-[#0A0A0A] text-sm text-[#F5F5F5] focus:outline-none focus:ring-2 focus:ring-[#F97316]/35 focus:border-[#F97316]"
          >
            {providers.map((p) => (
              <option key={p.id} value={p.id} className="bg-[#0A0A0A] text-[#F5F5F5]">
                {p.name} — {p.category} ({p.domain})
              </option>
            ))}
          </select>
          {activeProvider && (
            <p className="text-xs text-[#A3A3A3] leading-relaxed">{activeProvider.description}</p>
          )}
        </div>

        {/* Demo sandbox income simulation input */}
        {activeProvider?.supportsDemo && (
          <div className="space-y-2 pt-3 border-t border-white/[0.08]">
            <label htmlFor="demo-income" className="block text-sm font-medium text-[#F5F5F5]">
              Sandbox test {mode === 'monthly' ? 'monthly salary' : 'annual income'} (USD)
            </label>
            <input
              id="demo-income"
              type="number"
              min={100}
              step={100}
              value={demoIncomeOverride}
              onChange={(e) => setDemoIncomeOverride(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-white/[0.12] bg-[#0A0A0A] font-mono-tabular text-sm text-[#F5F5F5] focus:outline-none focus:ring-2 focus:ring-[#F97316]/35 focus:border-[#F97316]"
            />
            <p className="text-xs text-[#A3A3A3]">
              Evaluated server-side as{' '}
              <span className="font-mono-tabular text-[#D4D4D4]">
                {parsePathPreview} &gt;= {effectiveThreshold || 0}
              </span>
              . Never included in the generated proof.
            </p>
          </div>
        )}

        {/* 5. Masked server-side API token */}
        <div className="space-y-2">
          <label htmlFor="api-token" className="block text-sm font-medium text-[#F5F5F5]">
            Server-side API token{' '}
            <span className="font-normal text-[#A3A3A3]">
              {activeProvider?.supportsDemo ? '(optional in Sandbox)' : '(required)'}
            </span>
          </label>
          <div className="relative">
            <input
              id="api-token"
              type={showToken ? 'text' : 'password'}
              value={apiToken}
              onChange={(e) => setApiToken(e.target.value)}
              placeholder={
                activeProvider?.supportsDemo
                  ? 'Optional for Demo Payroll Sandbox'
                  : 'Paste provider Bearer token'
              }
              autoComplete="off"
              className="w-full pl-3.5 pr-11 py-2.5 rounded-lg border border-white/[0.12] bg-[#0A0A0A] font-mono-tabular text-sm text-[#F5F5F5] placeholder:text-[#737373] focus:outline-none focus:ring-2 focus:ring-[#F97316]/35 focus:border-[#F97316]"
            />
            <button
              type="button"
              onClick={() => setShowToken((prev) => !prev)}
              aria-label={showToken ? 'Hide token' : 'Show token'}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#A3A3A3] hover:text-[#F5F5F5] cursor-pointer"
            >
              {showToken ? (
                <EyeOff className="w-4 h-4" strokeWidth={1.5} />
              ) : (
                <Eye className="w-4 h-4" strokeWidth={1.5} />
              )}
            </button>
          </div>
          <p className="text-xs text-[#A3A3A3]">
            Transmitted once over HTTPS for server-side evaluation. Never logged, returned, or
            saved to localStorage.
          </p>
        </div>

        {/* 6. Optional recipient EVM address */}
        <div className="space-y-2">
          <label htmlFor="recipient-address" className="block text-sm font-medium text-[#F5F5F5]">
            Recipient EVM address <span className="font-normal text-[#A3A3A3]">(optional)</span>
          </label>
          <input
            id="recipient-address"
            type="text"
            value={recipientAddress}
            onChange={(e) => setRecipientAddress(e.target.value)}
            placeholder="0x…"
            autoComplete="off"
            className="w-full px-3.5 py-2.5 rounded-lg border border-white/[0.12] bg-[#0A0A0A] font-mono-tabular text-sm text-[#F5F5F5] placeholder:text-[#737373] focus:outline-none focus:ring-2 focus:ring-[#F97316]/35 focus:border-[#F97316]"
          />
          <p className="text-xs text-[#A3A3A3]">
            Bind this attestation to a specific landlord, lender, or verifier wallet address.
          </p>
        </div>

        {formError && (
          <div className="flex items-start gap-2.5 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.75} />
            <span>{formError}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3 px-5 rounded-lg bg-[#F97316] text-[#050505] text-sm font-semibold hover:bg-[#EA580C] transition-colors duration-200 disabled:opacity-60 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316]/35 focus-visible:ring-offset-2 focus-visible:ring-offset-[#121212]"
        >
          {submitting ? 'Generating Proof…' : 'Generate Verified Income Proof'}
        </button>
      </div>

      {/* Right: Proof Summary & AttestFlow Stepper */}
      <aside className="lg:col-span-5 space-y-6 lg:sticky lg:top-24">
        {submitting ? (
          <AttestFlow currentStep={progressStep} stages={PROGRESS_STAGES} />
        ) : (
          <div className="rounded-xl border border-white/[0.08] bg-[#121212] p-6">
            <div className="pb-4 border-b border-white/[0.08]">
              <p className="font-mono-tabular text-[11px] font-medium uppercase tracking-[0.14em] text-[#F97316]">
                Proof Summary
              </p>
              <h2 className="mt-1 font-display text-lg font-semibold text-[#F5F5F5]">
                What your verifier will see
              </h2>
            </div>

            <dl className="mt-5 space-y-4 text-sm">
              <div className="flex items-center justify-between gap-4 pb-3 border-b border-white/[0.06]">
                <dt className="text-[#A3A3A3]">Redacted ID</dt>
                <dd className="font-mono-tabular font-medium text-[#F5F5F5]">
                  {redactWorkerId(workerId)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 pb-3 border-b border-white/[0.06]">
                <dt className="text-[#A3A3A3]">Threshold predicate</dt>
                <dd className="font-mono-tabular font-semibold text-[#FDBA74]">
                  {effectiveThreshold >= 100
                    ? formatTierLabel(mode, effectiveThreshold)
                    : 'Enter amount'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 pb-3 border-b border-white/[0.06]">
                <dt className="text-[#A3A3A3]">JSON parsePath</dt>
                <dd className="font-mono-tabular text-xs font-medium text-[#F5F5F5]">
                  {parsePathPreview}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 pb-3 border-b border-white/[0.06]">
                <dt className="text-[#A3A3A3]">Provider host</dt>
                <dd className="font-mono-tabular text-xs text-[#D4D4D4] truncate max-w-[200px]">
                  {activeProvider?.domain ?? 'sandbox.payroll.primuslabs.local'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-[#A3A3A3]">Result disclosed</dt>
                <dd className="inline-flex items-center gap-1.5 text-xs font-medium text-[#F97316]">
                  <ShieldCheck className="w-3.5 h-3.5" strokeWidth={1.75} />
                  Boolean (true / false)
                </dd>
              </div>
            </dl>
          </div>
        )}

        <div className="rounded-xl border border-white/[0.08] bg-[#121212] p-6">
          <div className="flex items-center gap-2 text-sm font-medium text-[#F5F5F5]">
            <Lock className="w-4 h-4 text-[#F97316]" strokeWidth={1.75} />
            Never exposed or persisted
          </div>
          <ul className="mt-3 space-y-2 text-xs text-[#A3A3A3] leading-relaxed">
            <li>· Exact salary figure or net paycheck deposit amount</li>
            <li>· Payslip PDFs, tax documents, or bank account statements</li>
            <li>· Employer name, manager contact, or internal employee ID</li>
            <li>· Masked server-side Bearer tokens or API credentials</li>
          </ul>
        </div>
      </aside>
    </form>
  );
}
