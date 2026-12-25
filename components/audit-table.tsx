'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Download,
  ExternalLink,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { IncomeProofRecord } from '@/lib/types';
import {
  buildSampleProofs,
  deleteStoredProof,
  exportProofsAsCsv,
  loadStoredProofs,
  saveStoredProofs,
} from '@/lib/storage';
import { formatShortHash } from '@/lib/providers';
import { ProofResultCard } from './proof-result-card';
import { LogoMark } from './Logo';

type ModeFilter = 'all' | 'monthly' | 'annual';
type StatusFilter = 'all' | 'satisfied' | 'below' | 'anchored';

export function AuditTable() {
  const [proofs, setProofs] = useState<IncomeProofRecord[]>([]);
  const [loaded, setLoaded] = useState(false);

  const [query, setQuery] = useState('');
  const [modeFilter, setModeFilter] = useState<ModeFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [tierFilter, setTierFilter] = useState<string>('all');
  const [selectedProof, setSelectedProof] = useState<IncomeProofRecord | null>(null);

  useEffect(() => {
    let mounted = true;
    const init = async () => {
      const stored = loadStoredProofs();
      if (stored.length > 0) {
        if (mounted) {
          setProofs(stored);
          setLoaded(true);
        }
        return;
      }
      const seeded = await buildSampleProofs();
      saveStoredProofs(seeded);
      if (mounted) {
        setProofs(seeded);
        setLoaded(true);
      }
    };
    void init();
    return () => {
      mounted = false;
    };
  }, []);

  const availableTiers = useMemo(() => {
    const map = new Map<number, string>();
    for (const p of proofs) {
      map.set(p.thresholdUSD, p.tierLabel);
    }
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [proofs]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return proofs.filter((p) => {
      if (modeFilter !== 'all' && p.mode !== modeFilter) return false;
      if (statusFilter === 'satisfied' && !p.thresholdSatisfied) return false;
      if (statusFilter === 'below' && p.thresholdSatisfied) return false;
      if (statusFilter === 'anchored' && !p.onChain) return false;
      if (tierFilter !== 'all' && String(p.thresholdUSD) !== tierFilter) return false;
      if (q) {
        const haystack =
          `${p.redactedWorkerId} ${p.proofHash} ${p.providerName} ${p.tierLabel}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [proofs, modeFilter, statusFilter, tierFilter, query]);

  const metrics = useMemo(() => {
    const total = proofs.length;
    const satisfied = proofs.filter((p) => p.thresholdSatisfied).length;
    const anchored = proofs.filter((p) => Boolean(p.onChain)).length;
    return { total, satisfied, anchored };
  }, [proofs]);

  const handleDelete = (hash: string) => {
    const next = deleteStoredProof(hash);
    setProofs(next);
    if (selectedProof?.proofHash === hash) {
      setSelectedProof(null);
    }
  };

  const handleRestoreSamples = async () => {
    const samples = await buildSampleProofs();
    saveStoredProofs(samples);
    setProofs(samples);
    setModeFilter('all');
    setStatusFilter('all');
    setTierFilter('all');
    setQuery('');
  };

  const handleExportCsv = () => {
    const csv = exportProofsAsCsv(filtered);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'primus-income-audit.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Dark KPI strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 border border-white/[0.08] bg-[#121212] divide-y sm:divide-y-0 sm:divide-x divide-white/[0.08] rounded-xl overflow-hidden">
        <div className="px-6 py-5">
          <p className="text-xs font-medium text-[#A3A3A3]">Stored proofs</p>
          <p className="mt-1 font-mono-tabular text-2xl font-semibold text-[#F5F5F5]">
            {loaded ? metrics.total : '—'}
          </p>
        </div>
        <div className="px-6 py-5">
          <p className="text-xs font-medium text-[#A3A3A3]">Threshold satisfied</p>
          <p className="mt-1 font-mono-tabular text-2xl font-semibold text-[#F97316]">
            {loaded ? metrics.satisfied : '—'}
          </p>
        </div>
        <div className="px-6 py-5">
          <p className="text-xs font-medium text-[#A3A3A3]">BNB Testnet anchored</p>
          <p className="mt-1 font-mono-tabular text-2xl font-semibold text-[#FDBA74]">
            {loaded ? metrics.anchored : '—'}
          </p>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search
              className="w-4 h-4 text-[#737373] absolute left-3 top-1/2 -translate-y-1/2"
              strokeWidth={1.5}
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search ID, hash, or provider…"
              className="pl-9 pr-3.5 py-2 w-60 rounded-lg border border-white/[0.1] bg-[#0A0A0A] text-sm text-[#F5F5F5] placeholder:text-[#737373] focus:outline-none focus:ring-2 focus:ring-[#F97316]/35 focus:border-[#F97316]"
            />
          </div>

          <div className="inline-flex p-1 rounded-lg bg-[#0A0A0A] border border-white/[0.08]">
            {(['all', 'monthly', 'annual'] as ModeFilter[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setModeFilter(m)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  modeFilter === m
                    ? 'bg-[#F97316] text-[#050505]'
                    : 'text-[#A3A3A3] hover:text-[#F5F5F5]'
                }`}
              >
                {m === 'all' ? 'All modes' : m === 'monthly' ? 'Monthly' : 'Annual'}
              </button>
            ))}
          </div>

          <div className="inline-flex p-1 rounded-lg bg-[#0A0A0A] border border-white/[0.08]">
            {(['all', 'satisfied', 'below', 'anchored'] as StatusFilter[]).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  statusFilter === s
                    ? 'bg-[#F97316] text-[#050505]'
                    : 'text-[#A3A3A3] hover:text-[#F5F5F5]'
                }`}
              >
                {s === 'all'
                  ? 'All statuses'
                  : s === 'satisfied'
                    ? 'Satisfied'
                    : s === 'below'
                      ? 'Below'
                      : 'Anchored'}
              </button>
            ))}
          </div>

          <select
            value={tierFilter}
            onChange={(e) => setTierFilter(e.target.value)}
            aria-label="Filter by income threshold tier"
            className="px-3 py-2 rounded-lg border border-white/[0.1] bg-[#0A0A0A] text-xs font-medium text-[#F5F5F5] focus:outline-none focus:ring-2 focus:ring-[#F97316]/35 focus:border-[#F97316]"
          >
            <option value="all" className="bg-[#0A0A0A]">All tiers</option>
            {availableTiers.map(([amount, label]) => (
              <option key={amount} value={String(amount)} className="bg-[#0A0A0A]">
                {label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-white/[0.1] bg-[#121212] text-[#F5F5F5] hover:border-[#F97316]/50 disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" strokeWidth={1.5} />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => void handleRestoreSamples()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-white/[0.1] bg-[#121212] text-[#F5F5F5] hover:border-[#F97316]/50 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} />
            Reset samples
          </button>
          <Link
            href="/create"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#F97316] text-[#050505] hover:bg-[#EA580C] transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={2} />
            New proof
          </Link>
        </div>
      </div>

      {/* Dark table */}
      <div className="rounded-xl border border-white/[0.08] bg-[#121212] overflow-hidden">
        {!loaded ? (
          <div className="p-8 space-y-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-10 rounded bg-white/[0.05] animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <p className="font-display text-base font-semibold text-[#F5F5F5]">
              No matching proofs found
            </p>
            <p className="mt-1.5 text-sm text-[#A3A3A3]">
              Adjust your filters or generate a new income attestation.
            </p>
            <Link
              href="/create"
              className="mt-5 inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg bg-[#F97316] text-[#050505] hover:bg-[#EA580C] transition-colors"
            >
              Create Income Proof
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left">
              <thead>
                <tr className="border-b border-white/[0.08] bg-[#161616] font-mono-tabular text-[11px] uppercase tracking-wider text-[#A3A3A3]">
                  <th className="py-3 pl-6 pr-4">Redacted ID</th>
                  <th className="py-3 px-4">Mode &amp; Tier</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Provider</th>
                  <th className="py-3 px-4">Proof Hash</th>
                  <th className="py-3 px-4">Registry</th>
                  <th className="py-3 px-4">Issued</th>
                  <th className="py-3 pl-4 pr-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-sm">
                {filtered.map((proof) => (
                  <tr
                    key={proof.proofHash}
                    onClick={() => setSelectedProof(proof)}
                    className="hover:bg-white/[0.03] transition-colors cursor-pointer"
                  >
                    <td className="py-3.5 pl-6 pr-4 font-mono-tabular text-xs font-medium text-[#F5F5F5]">
                      {proof.redactedWorkerId}
                      {proof.isSample && (
                        <span className="ml-2 font-sans font-normal text-[#737373]">Sample</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-mono-tabular text-xs font-medium text-[#F5F5F5]">
                        {proof.tierLabel}
                      </span>
                      <span className="block text-xs text-[#A3A3A3]">
                        {proof.mode === 'monthly' ? 'Monthly Salary' : 'Annual Income'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium border whitespace-nowrap ${
                          proof.thresholdSatisfied
                            ? 'bg-[#F97316]/[0.12] border-[#F97316]/30 text-[#FDBA74]'
                            : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                        }`}
                      >
                        {proof.thresholdSatisfied ? 'Satisfied' : 'Below tier'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#D4D4D4]">
                      {proof.providerName}
                    </td>
                    <td className="py-3.5 px-4 font-mono-tabular text-xs text-[#A3A3A3]">
                      {formatShortHash(proof.proofHash)}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#A3A3A3]">
                      {proof.onChain
                        ? proof.onChain.status === 'anchored'
                          ? 'Anchored'
                          : 'Simulated'
                        : 'Off-chain'}
                    </td>
                    <td className="py-3.5 px-4 font-mono-tabular text-xs text-[#A3A3A3] whitespace-nowrap">
                      {new Date(proof.issuedAt).toLocaleDateString()}
                    </td>
                    <td
                      className="py-3.5 pl-4 pr-6 text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-3">
                        <Link
                          href={`/verify?hash=${encodeURIComponent(proof.proofHash)}`}
                          aria-label="Open proof in verifier"
                          className="text-[#A3A3A3] hover:text-[#F97316] transition-colors"
                        >
                          <ExternalLink className="w-4 h-4" strokeWidth={1.5} />
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDelete(proof.proofHash)}
                          aria-label="Delete proof"
                          className="text-[#737373] hover:text-red-400 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Inspection slide-over */}
      {selectedProof && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-end bg-black/75"
          role="dialog"
          aria-modal="true"
          aria-label="Proof inspection drawer"
        >
          <div className="w-full max-w-2xl h-full bg-[#0A0A0A] border-l border-white/[0.08] flex flex-col">
            <div className="px-6 py-4 bg-[#121212] border-b border-white/[0.08] flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <LogoMark size={26} />
                <div>
                  <h2 className="font-display text-base font-semibold text-[#F5F5F5]">
                    Attestation Detail
                  </h2>
                  <p className="text-xs text-[#A3A3A3] font-mono-tabular">
                    {selectedProof.redactedWorkerId} · {selectedProof.tierLabel}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProof(null)}
                aria-label="Close detail drawer"
                className="p-2 rounded-lg text-[#A3A3A3] hover:text-[#F5F5F5] hover:bg-white/[0.06] cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>
            <div className="flex-1 overflow-auto p-6 bg-[#050505]">
              <ProofResultCard
                proof={selectedProof}
                onProofUpdated={(updated) => {
                  setSelectedProof(updated);
                  setProofs((prev) =>
                    prev.map((item) =>
                      item.proofHash === updated.proofHash ? updated : item
                    )
                  );
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
