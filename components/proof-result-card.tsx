'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Anchor,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  ExternalLink,
  Link2,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type { IncomeProofRecord, OnChainAnchor } from '@/lib/types';
import { formatShortAddress, formatShortHash } from '@/lib/providers';
import { attachOnChainAnchor, buildShareLink } from '@/lib/storage';
import { anchorProofToRegistry } from '@/lib/wallet';
import { useWallet } from './wallet-context';
import { LogoMark } from './Logo';

interface ProofResultCardProps {
  proof: IncomeProofRecord;
  onProofUpdated?: (updated: IncomeProofRecord) => void;
  showResetButton?: boolean;
  onReset?: () => void;
}

export function ProofResultCard({
  proof,
  onProofUpdated,
  showResetButton = false,
  onReset,
}: ProofResultCardProps) {
  const { address, hasInjectedWallet } = useWallet();
  const [copiedHash, setCopiedHash] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [showJson, setShowJson] = useState(false);
  const [anchoring, setAnchoring] = useState(false);
  const [anchorError, setAnchorError] = useState<string | null>(null);
  const [localAnchor, setLocalAnchor] = useState<OnChainAnchor | undefined>(proof.onChain);

  const activeAnchor = localAnchor ?? proof.onChain;

  const handleCopyHash = async () => {
    await navigator.clipboard.writeText(proof.proofHash);
    setCopiedHash(true);
    setTimeout(() => setCopiedHash(false), 1800);
  };

  const handleCopyShareLink = async () => {
    const url = buildShareLink({ ...proof, onChain: activeAnchor });
    await navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleDownloadJson = () => {
    const payload = { ...proof, onChain: activeAnchor };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `primus-income-proof-${proof.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAnchorOnChain = async (simulateOnly: boolean) => {
    setAnchorError(null);
    setAnchoring(true);
    try {
      const anchor = await anchorProofToRegistry({
        proof,
        accountAddress: address,
        forceSimulate: simulateOnly,
      });
      setLocalAnchor(anchor);
      attachOnChainAnchor(proof.proofHash, anchor);
      onProofUpdated?.({ ...proof, onChain: anchor });
    } catch (err) {
      setAnchorError(err instanceof Error ? err.message : 'Unable to record proof hash.');
    } finally {
      setAnchoring(false);
    }
  };

  const hasConfiguredContract = Boolean(process.env.NEXT_PUBLIC_REGISTRY_CONTRACT_ADDRESS?.trim());

  return (
    <div className="rounded-xl border border-white/[0.1] bg-[#121212] overflow-hidden">
      {/* Certificate Header */}
      <div className="px-6 py-5 border-b border-white/[0.08] bg-[#161616] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <LogoMark size={34} />
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h3 className="font-display text-lg font-semibold text-[#F5F5F5]">
                {proof.thresholdSatisfied
                  ? 'Income threshold verified'
                  : 'Below requested threshold'}
              </h3>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-medium border whitespace-nowrap ${
                  proof.thresholdSatisfied
                    ? 'bg-[#F97316]/[0.12] border-[#F97316]/35 text-[#FDBA74]'
                    : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                }`}
              >
                {proof.thresholdSatisfied ? (
                  <ShieldCheck className="w-3.5 h-3.5 text-[#F97316]" strokeWidth={1.75} />
                ) : (
                  <ShieldAlert className="w-3.5 h-3.5 text-amber-400" strokeWidth={1.75} />
                )}
                {proof.thresholdSatisfied ? 'Verified' : 'Below Tier'}
              </span>
            </div>
            <p className="mt-1 text-xs text-[#A3A3A3]">
              {proof.attestationMode === 'live-mpc'
                ? 'Live Primus zkTLS MPC attestation'
                : 'Signed demo attestation mode'}{' '}
              · {proof.providerName} · Raw salary withheld
            </p>
          </div>
        </div>

        <span className="font-mono-tabular text-lg font-semibold text-[#F97316] whitespace-nowrap">
          {proof.tierLabel}
        </span>
      </div>

      {/* Metadata Grid */}
      <div className="p-6 space-y-6">
        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-5 pb-6 border-b border-white/[0.08] text-sm">
          <div>
            <dt className="text-xs text-[#A3A3A3]">Redacted user ID</dt>
            <dd className="mt-1 font-mono-tabular font-medium text-[#F5F5F5]">
              {proof.redactedWorkerId}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#A3A3A3]">Proof mode</dt>
            <dd className="mt-1 font-medium text-[#F5F5F5]">
              {proof.mode === 'monthly' ? 'Monthly Salary' : 'Annual Income'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#A3A3A3]">Condition evaluated</dt>
            <dd className="mt-1 font-mono-tabular text-xs font-medium text-[#FDBA74]">
              {proof.attestation.conditionEvaluated}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#A3A3A3]">Issued timestamp</dt>
            <dd className="mt-1 font-mono-tabular text-xs text-[#F5F5F5]">
              {new Date(proof.issuedAt).toLocaleString()}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#A3A3A3]">Recipient binding</dt>
            <dd className="mt-1 font-mono-tabular text-xs text-[#F5F5F5]">
              {proof.recipientAddress
                ? formatShortAddress(proof.recipientAddress)
                : 'Unbound (any verifier)'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#A3A3A3]">SDK verification</dt>
            <dd className="mt-1 text-xs font-medium text-[#F97316]">
              {proof.sdkVerified ? 'Signature verified' : 'Pending check'}
            </dd>
          </div>
        </dl>

        {/* Proof hash row */}
        <div className="pb-6 border-b border-white/[0.08]">
          <p className="text-xs text-[#A3A3A3]">Canonical Proof Hash (SHA-256)</p>
          <div className="mt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <code className="font-mono-tabular text-xs text-[#F5F5F5] break-all">
              {proof.proofHash}
            </code>
            <button
              type="button"
              onClick={() => void handleCopyHash()}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-white/[0.12] bg-[#0A0A0A] text-[#F5F5F5] hover:border-[#F97316]/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedHash ? (
                <Check className="w-3.5 h-3.5 text-[#F97316]" strokeWidth={1.75} />
              ) : (
                <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
              )}
              {copiedHash ? 'Copied' : 'Copy Hash'}
            </button>
          </div>
        </div>

        {/* BNB Chain Testnet Registry */}
        <div className="pb-6 border-b border-white/[0.08]">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-[#F5F5F5]">
                BNB Chain Testnet Registry
              </p>
              <p className="mt-0.5 text-xs text-[#A3A3A3]">
                {activeAnchor
                  ? `${activeAnchor.status === 'anchored' ? 'Recorded on-chain' : 'Simulated in demo mode'} · Block #${activeAnchor.blockNumber.toLocaleString()}`
                  : 'Optional: anchor only the proof hash to IncomeProofRegistry.sol (chainId 0x61).'}
              </p>
            </div>

            {!activeAnchor && (
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {hasInjectedWallet && address && hasConfiguredContract ? (
                  <button
                    type="button"
                    onClick={() => void handleAnchorOnChain(false)}
                    disabled={anchoring}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#F97316] text-[#050505] hover:bg-[#EA580C] transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap"
                  >
                    <Anchor className="w-3.5 h-3.5" strokeWidth={1.75} />
                    {anchoring ? 'Anchoring…' : 'Anchor on BNB Testnet'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void handleAnchorOnChain(true)}
                    disabled={anchoring}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-[#F97316]/40 bg-[#F97316]/[0.1] text-[#FDBA74] hover:bg-[#F97316]/[0.18] transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap"
                  >
                    <Anchor className="w-3.5 h-3.5 text-[#F97316]" strokeWidth={1.75} />
                    {anchoring ? 'Simulating…' : 'Simulate BNB Anchor'}
                  </button>
                )}
              </div>
            )}
          </div>

          {anchorError && <p className="mt-3 text-xs text-red-400">{anchorError}</p>}

          {activeAnchor && (
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-3 border-t border-white/[0.06]">
              <div>
                <span className="text-[#A3A3A3]">Transaction hash</span>
                <p className="mt-0.5 font-mono-tabular text-[#F5F5F5] break-all">
                  {formatShortHash(activeAnchor.txHash)}
                </p>
              </div>
              <div className="flex items-end sm:justify-end gap-4">
                <span className="text-[#FDBA74]">
                  {activeAnchor.status === 'simulated' ? 'Simulated receipt' : 'Confirmed receipt'}
                </span>
                {activeAnchor.explorerUrl && activeAnchor.status === 'anchored' && (
                  <a
                    href={activeAnchor.explorerUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-[#F97316] hover:underline"
                  >
                    BscScan Testnet
                    <ExternalLink className="w-3 h-3" strokeWidth={1.5} />
                  </a>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void handleCopyShareLink()}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-[#F97316] text-[#050505] hover:bg-[#EA580C] transition-colors cursor-pointer whitespace-nowrap"
            >
              {copiedLink ? (
                <Check className="w-4 h-4" strokeWidth={2} />
              ) : (
                <Link2 className="w-4 h-4" strokeWidth={1.75} />
              )}
              {copiedLink ? 'Verification Link Copied' : 'Share Verification Link'}
            </button>

            <button
              type="button"
              onClick={handleDownloadJson}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border border-white/[0.12] bg-[#0A0A0A] text-[#F5F5F5] hover:border-[#F97316]/50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-4 h-4" strokeWidth={1.5} />
              Download JSON
            </button>

            <Link
              href={`/verify?hash=${encodeURIComponent(proof.proofHash)}`}
              className="text-sm font-medium text-[#A3A3A3] hover:text-[#F97316] underline-offset-4 hover:underline whitespace-nowrap"
            >
              Open Verifier
            </Link>
          </div>

          {showResetButton && onReset && (
            <button
              type="button"
              onClick={onReset}
              className="text-sm font-medium text-[#A3A3A3] hover:text-[#F5F5F5] cursor-pointer whitespace-nowrap"
            >
              Create another proof
            </button>
          )}
        </div>

        {/* Collapsible Attestation JSON */}
        <div className="pt-2">
          <button
            type="button"
            onClick={() => setShowJson((prev) => !prev)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A3A3A3] hover:text-[#F5F5F5] cursor-pointer"
          >
            {showJson ? (
              <ChevronUp className="w-4 h-4" strokeWidth={1.5} />
            ) : (
              <ChevronDown className="w-4 h-4" strokeWidth={1.5} />
            )}
            {showJson ? 'Hide signed attestation JSON' : 'Inspect signed attestation JSON'}
          </button>

          {showJson && (
            <pre className="mt-3 p-4 rounded-lg border border-white/[0.08] bg-[#050505] font-mono-tabular text-xs text-[#D4D4D4] overflow-x-auto max-h-80">
              {JSON.stringify({ ...proof, onChain: activeAnchor }, null, 2)}
            </pre>
          )}
        </div>
      </div>
    </div>
  );
}
