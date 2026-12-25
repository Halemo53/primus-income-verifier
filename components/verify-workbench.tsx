'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  CheckCircle2,
  FileCode2,
  SearchCheck,
  ShieldAlert,
  ShieldCheck,
  Upload,
  XCircle,
} from 'lucide-react';
import type { IncomeProofRecord, VerifyProofResponse } from '@/lib/types';
import {
  decodeSharedPayload,
  findStoredProofByHash,
  loadStoredProofs,
} from '@/lib/storage';
import { formatShortAddress } from '@/lib/providers';
import { ContractDrawer } from './contract-drawer';
import { LogoMark } from './Logo';

export function VerifyWorkbench() {
  const searchParams = useSearchParams();
  const [inputText, setInputText] = useState(() => {
    const payloadParam = searchParams.get('payload');
    if (payloadParam) {
      const decoded = decodeSharedPayload(payloadParam);
      if (decoded) return JSON.stringify(decoded, null, 2);
    }
    return searchParams.get('hash') ?? '';
  });
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<VerifyProofResponse | null>(null);
  const [contractOpen, setContractOpen] = useState(false);

  const runVerification = useCallback(async (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) {
      setError('Paste a proof JSON envelope or a 0x proof hash to verify.');
      return;
    }

    setError(null);
    setVerifying(true);
    setResult(null);

    try {
      if (/^0x[a-fA-F0-9]{64}$/.test(trimmed)) {
        const local = findStoredProofByHash(trimmed);
        if (!local) {
          setResult({
            valid: false,
            status: 'hash-only',
            reason:
              'Proof hash was not found in this browser registry. Paste the full signed proof JSON or open the complete share link to verify offline.',
            checks: [
              {
                label: 'Hash Format',
                passed: true,
                detail: 'Valid 32-byte SHA-256 hex digest.',
              },
              {
                label: 'Local Registry Lookup',
                passed: false,
                detail: 'No matching proof envelope stored in localStorage.',
              },
            ],
          });
          return;
        }
        const res = await fetch('/api/proof/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ proof: local }),
        });
        const data = (await res.json()) as VerifyProofResponse;
        setResult(data);
        return;
      }

      let parsed: unknown;
      try {
        parsed = JSON.parse(trimmed);
      } catch {
        setError('Input is neither a valid 64-char hex proof hash nor valid JSON.');
        return;
      }

      const res = await fetch('/api/proof/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ proof: parsed }),
      });
      const data = (await res.json()) as VerifyProofResponse;
      setResult(data);
    } catch {
      setError('Unable to reach verification endpoint. Please retry.');
    } finally {
      setVerifying(false);
    }
  }, []);

  useEffect(() => {
    const initial = inputText.trim();
    if (!initial) return;
    const payloadParam = searchParams.get('payload');
    const hashParam = searchParams.get('hash');
    if (!payloadParam && !hashParam) return;
    const timer = window.setTimeout(() => {
      void runVerification(initial);
    }, 0);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      setInputText(content);
      if (content) void runVerification(content);
    };
    reader.readAsText(file);
  };

  const handleLoadLatest = () => {
    const proofs = loadStoredProofs();
    if (proofs.length === 0) {
      setError('No saved proofs found in localStorage yet. Create one first on /create.');
      return;
    }
    const serialized = JSON.stringify(proofs[0], null, 2);
    setInputText(serialized);
    void runVerification(serialized);
  };

  const handleLoadTamperedDemo = () => {
    const proofs = loadStoredProofs();
    if (proofs.length === 0) {
      setError('Create a proof first to test tamper detection.');
      return;
    }
    const tampered: IncomeProofRecord = {
      ...proofs[0],
      thresholdUSD: proofs[0].thresholdUSD + 5000,
    };
    const serialized = JSON.stringify(tampered, null, 2);
    setInputText(serialized);
    void runVerification(serialized);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Centered dark card */}
      <div className="rounded-xl border border-white/[0.08] bg-[#121212] p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/[0.08]">
          <div className="flex items-center gap-2.5">
            <LogoMark size={26} />
            <label htmlFor="verify-input" className="text-sm font-medium text-[#F5F5F5]">
              Proof JSON envelope or SHA-256 hash
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs font-medium">
            <button
              type="button"
              onClick={handleLoadLatest}
              className="text-[#F97316] hover:text-[#FDBA74] cursor-pointer"
            >
              Load latest saved
            </button>
            <button
              type="button"
              onClick={handleLoadTamperedDemo}
              className="text-[#A3A3A3] hover:text-[#F5F5F5] cursor-pointer"
            >
              Test tampered proof
            </button>
          </div>
        </div>

        <textarea
          id="verify-input"
          rows={11}
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder={'{\n  "proofHash": "0x...",\n  "thresholdUSD": 5000,\n  "attestation": { ... }\n}\n\nor paste a 0x proof hash…'}
          className="w-full p-4 rounded-lg border border-white/[0.12] bg-[#0A0A0A] font-mono-tabular text-xs leading-relaxed text-[#F5F5F5] placeholder:text-[#737373] focus:outline-none focus:ring-2 focus:ring-[#F97316]/35 focus:border-[#F97316]"
        />

        {error && (
          <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {error}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void runVerification(inputText)}
              disabled={verifying}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-[#F97316] text-[#050505] hover:bg-[#EA580C] transition-colors disabled:opacity-60 cursor-pointer"
            >
              <SearchCheck className="w-4 h-4" strokeWidth={2} />
              {verifying ? 'Verifying…' : 'Verify Proof'}
            </button>

            <label className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border border-white/[0.12] bg-[#0A0A0A] text-[#F5F5F5] hover:border-[#F97316]/50 transition-colors cursor-pointer">
              <Upload className="w-4 h-4" strokeWidth={1.5} />
              Upload .json
              <input
                type="file"
                accept=".json,application/json"
                onChange={handleFileUpload}
                className="sr-only"
              />
            </label>
          </div>

          <button
            type="button"
            onClick={() => setContractOpen(true)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A3A3A3] hover:text-[#F97316] cursor-pointer"
          >
            <FileCode2 className="w-3.5 h-3.5" strokeWidth={1.5} />
            IncomeProofRegistry.sol
          </button>
        </div>
      </div>

      {/* Result panel */}
      {result && (
        <div
          className={`rounded-xl border overflow-hidden bg-[#121212] ${
            result.valid
              ? 'border-[#F97316]/40'
              : result.status === 'tampered'
                ? 'border-red-500/40'
                : 'border-amber-500/35'
          }`}
        >
          <div
            className={`px-6 py-5 border-b border-white/[0.08] flex items-start gap-3 ${
              result.valid
                ? 'bg-[#F97316]/[0.12]'
                : result.status === 'tampered'
                  ? 'bg-red-500/10'
                  : 'bg-amber-500/10'
            }`}
          >
            {result.valid ? (
              <ShieldCheck className="w-5 h-5 text-[#F97316] shrink-0 mt-0.5" strokeWidth={2} />
            ) : (
              <ShieldAlert
                className={`w-5 h-5 shrink-0 mt-0.5 ${
                  result.status === 'tampered' ? 'text-red-400' : 'text-amber-400'
                }`}
                strokeWidth={2}
              />
            )}
            <div>
              <h2 className="font-display text-lg font-semibold text-[#F5F5F5]">
                {result.valid
                  ? 'Proof Verified Authentic'
                  : result.status === 'tampered'
                    ? 'Tampering Detected'
                    : result.status === 'hash-only'
                      ? 'Full Envelope Required'
                      : 'Invalid Proof Format'}
              </h2>
              <p className="mt-1 text-xs text-[#D4D4D4] leading-relaxed">{result.reason}</p>
            </div>
          </div>

          <div className="p-6 space-y-6">
            {result.proofSummary && (
              <dl className="grid grid-cols-2 sm:grid-cols-3 gap-4 pb-5 border-b border-white/[0.08] text-xs">
                <div>
                  <dt className="text-[#A3A3A3]">Redacted ID</dt>
                  <dd className="mt-0.5 font-mono-tabular font-medium text-[#F5F5F5]">
                    {result.proofSummary.redactedWorkerId}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#A3A3A3]">Verified tier</dt>
                  <dd className="mt-0.5 font-mono-tabular font-semibold text-[#FDBA74]">
                    {result.proofSummary.tierLabel}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#A3A3A3]">Threshold outcome</dt>
                  <dd
                    className={`mt-0.5 font-medium ${
                      result.proofSummary.thresholdSatisfied ? 'text-[#F97316]' : 'text-amber-300'
                    }`}
                  >
                    {result.proofSummary.thresholdSatisfied ? 'Satisfied' : 'Below threshold'}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#A3A3A3]">Provider</dt>
                  <dd className="mt-0.5 text-[#F5F5F5]">{result.proofSummary.providerName}</dd>
                </div>
                <div>
                  <dt className="text-[#A3A3A3]">Recipient</dt>
                  <dd className="mt-0.5 font-mono-tabular text-[#F5F5F5]">
                    {result.proofSummary.recipientAddress
                      ? formatShortAddress(result.proofSummary.recipientAddress)
                      : 'Unbound'}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#A3A3A3]">Attestation mode</dt>
                  <dd className="mt-0.5 text-[#F5F5F5]">
                    {result.proofSummary.attestationMode === 'live-mpc' ? 'Live MPC' : 'Demo HMAC'}
                  </dd>
                </div>
              </dl>
            )}

            <div>
              <p className="font-mono-tabular text-[11px] uppercase tracking-[0.12em] text-[#A3A3A3] mb-3">
                Integrity Checks
              </p>
              <ul className="divide-y divide-white/[0.06]">
                {result.checks.map((check) => (
                  <li key={check.label} className="py-2.5 flex items-start gap-2.5">
                    {check.passed ? (
                      <CheckCircle2
                        className="w-4 h-4 text-[#F97316] shrink-0 mt-0.5"
                        strokeWidth={2}
                      />
                    ) : (
                      <XCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" strokeWidth={2} />
                    )}
                    <div>
                      <p className="text-xs font-medium text-[#F5F5F5]">{check.label}</p>
                      <p className="mt-0.5 text-xs text-[#A3A3A3]">{check.detail}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      <ContractDrawer open={contractOpen} onClose={() => setContractOpen(false)} />
    </div>
  );
}
