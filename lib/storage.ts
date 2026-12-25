import type { IncomeProofRecord, OnChainAnchor } from './types';

const STORAGE_KEY = 'primus_income_verifier_proofs_v1';

async function sha256Browser(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return `0x${Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')}`;
}

export function loadStoredProofs(): IncomeProofRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as IncomeProofRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveStoredProofs(proofs: IncomeProofRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(proofs));
  } catch {
    // Ignore storage quota errors in restricted browsing contexts
  }
}

export function upsertStoredProof(proof: IncomeProofRecord): IncomeProofRecord[] {
  const current = loadStoredProofs();
  const filtered = current.filter((item) => item.proofHash !== proof.proofHash);
  const next = [proof, ...filtered];
  saveStoredProofs(next);
  return next;
}

export function attachOnChainAnchor(proofHash: string, anchor: OnChainAnchor): IncomeProofRecord[] {
  const current = loadStoredProofs();
  const next = current.map((item) =>
    item.proofHash === proofHash ? { ...item, onChain: anchor } : item
  );
  saveStoredProofs(next);
  return next;
}

export function deleteStoredProof(proofHash: string): IncomeProofRecord[] {
  const current = loadStoredProofs();
  const next = current.filter((item) => item.proofHash !== proofHash);
  saveStoredProofs(next);
  return next;
}

export function findStoredProofByHash(hash: string): IncomeProofRecord | undefined {
  const normalized = hash.trim().toLowerCase();
  return loadStoredProofs().find((item) => item.proofHash.toLowerCase() === normalized);
}

/**
 * Generates deterministic, canonically hashed sample proofs so the /audit workspace
 * has realistic domain examples immediately on first load, and each sample passes
 * structural and canonical hash verification on /verify.
 */
export async function buildSampleProofs(): Promise<IncomeProofRecord[]> {
  const now = Date.now();
  const defs: Array<{
    id: string;
    workerRaw: string;
    redacted: string;
    mode: 'monthly' | 'annual';
    thresholdUSD: number;
    tierLabel: string;
    thresholdSatisfied: boolean;
    providerId: string;
    providerName: string;
    providerCategory: 'Sandbox' | 'Payroll' | 'Open Banking';
    providerDomain: string;
    recipientAddress: string | null;
    ageHours: number;
    anchored?: boolean;
  }> = [
    {
      id: 'prf_sample_rental_01',
      workerRaw: 'EMP-88412',
      redacted: 'EMP-•••12',
      mode: 'monthly',
      thresholdUSD: 5000,
      tierLabel: '≥ $5,000 / mo',
      thresholdSatisfied: true,
      providerId: 'primus-demo-payroll',
      providerName: 'Demo Payroll Sandbox',
      providerCategory: 'Sandbox',
      providerDomain: 'sandbox.payroll.primuslabs.local',
      recipientAddress: '0x3a94c51b2d78e0f1c6b24d8e91f0a2b7c4d8e910',
      ageHours: 6,
      anchored: true,
    },
    {
      id: 'prf_sample_visa_02',
      workerRaw: 'CTR-40928',
      redacted: 'CTR-•••28',
      mode: 'annual',
      thresholdUSD: 60000,
      tierLabel: '≥ $60,000 / yr',
      thresholdSatisfied: true,
      providerId: 'deel-contractor',
      providerName: 'Deel Global Payroll',
      providerCategory: 'Payroll',
      providerDomain: 'api.letsdeel.com',
      recipientAddress: null,
      ageHours: 29,
    },
    {
      id: 'prf_sample_credit_03',
      workerRaw: 'USR-71305',
      redacted: 'USR-•••05',
      mode: 'monthly',
      thresholdUSD: 8000,
      tierLabel: '≥ $8,000 / mo',
      thresholdSatisfied: false,
      providerId: 'plaid-income',
      providerName: 'Plaid Income API',
      providerCategory: 'Open Banking',
      providerDomain: 'production.plaid.com',
      recipientAddress: '0x8b12f04e5a93c7d6e2f10a4b9c8d7e6f5a4b3c21',
      ageHours: 74,
    },
  ];

  const records: IncomeProofRecord[] = [];
  for (const def of defs) {
    const timestamp = now - def.ageHours * 3600 * 1000;
    const parsePath = def.mode === 'monthly' ? '$.monthlyIncomeUSD' : '$.annualIncomeUSD';
    const workerCommitment = await sha256Browser(`primus-worker:${def.workerRaw}`);
    const requestHash = await sha256Browser(
      JSON.stringify({ provider: def.providerDomain, parsePath, timestamp })
    );
    const attestors = ['0x94d2f0c812b3847f9a0e42c1c7546d2a5c309b11'];
    const conditionEvaluated = `${parsePath} >= ${def.thresholdUSD}`;
    const signature = await sha256Browser(
      JSON.stringify({
        protocol: 'primus-zktls',
        parsePath,
        conditionEvaluated,
        thresholdSatisfied: def.thresholdSatisfied,
        timestamp,
        requestHash,
      })
    );
    const proofHash = await sha256Browser(
      JSON.stringify({
        workerCommitment,
        mode: def.mode,
        thresholdUSD: def.thresholdUSD,
        thresholdSatisfied: def.thresholdSatisfied,
        providerId: def.providerId,
        recipientAddress: def.recipientAddress ?? '0x0000000000000000000000000000000000000000',
        parsePath,
        timestamp,
        signature,
      })
    );

    const record: IncomeProofRecord = {
      id: def.id,
      proofHash,
      redactedWorkerId: def.redacted,
      workerCommitment,
      mode: def.mode,
      thresholdUSD: def.thresholdUSD,
      tierLabel: def.tierLabel,
      thresholdSatisfied: def.thresholdSatisfied,
      providerId: def.providerId,
      providerName: def.providerName,
      providerCategory: def.providerCategory,
      recipientAddress: def.recipientAddress,
      parsePath,
      issuedAt: new Date(timestamp).toISOString(),
      timestamp,
      attestationMode: 'demo-hmac',
      sdkVerified: true,
      isSample: true,
      attestation: {
        protocol: 'primus-zktls',
        mode: 'demo-hmac',
        parsePath,
        parseType: 'json',
        providerDomain: def.providerDomain,
        requestHash,
        conditionEvaluated,
        thresholdSatisfied: def.thresholdSatisfied,
        recipient: def.recipientAddress ?? '0x0000000000000000000000000000000000000000',
        timestamp,
        attestors,
        signature,
      },
    };

    if (def.anchored) {
      const txHash = await sha256Browser(`tx:${proofHash}`);
      record.onChain = {
        status: 'simulated',
        chainId: '0x61',
        chainName: 'BNB Smart Chain Testnet',
        contractAddress: '0x71C7656EC7ab88b098defB751B7401B5f6d8976F',
        txHash,
        blockNumber: 46830142,
        anchoredAt: new Date(timestamp + 14000).toISOString(),
        explorerUrl: `https://testnet.bscscan.com/tx/${txHash}`,
      };
    }

    records.push(record);
  }
  return records;
}

export function buildShareLink(proof: IncomeProofRecord): string {
  if (typeof window === 'undefined') return `/verify?hash=${encodeURIComponent(proof.proofHash)}`;
  const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(proof))));
  return `${window.location.origin}/verify?hash=${encodeURIComponent(proof.proofHash)}&payload=${encodeURIComponent(encoded)}`;
}

export function decodeSharedPayload(encoded: string): IncomeProofRecord | null {
  try {
    const json = decodeURIComponent(escape(atob(encoded)));
    return JSON.parse(json) as IncomeProofRecord;
  } catch {
    return null;
  }
}

export function exportProofsAsCsv(proofs: IncomeProofRecord[]): string {
  const headers = [
    'Proof Hash',
    'Redacted ID',
    'Mode',
    'Tier',
    'Threshold USD',
    'Satisfied',
    'Provider',
    'On-Chain Status',
    'Issued At',
  ];
  const rows = proofs.map((p) => [
    p.proofHash,
    p.redactedWorkerId,
    p.mode,
    p.tierLabel,
    String(p.thresholdUSD),
    p.thresholdSatisfied ? 'Satisfied' : 'Below Threshold',
    p.providerName,
    p.onChain ? p.onChain.status : 'Off-chain',
    p.issuedAt,
  ]);
  const escapeCsv = (val: string) => `"${val.replace(/"/g, '""')}"`;
  return [headers, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\n');
}
