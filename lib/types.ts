export type ProofMode = 'monthly' | 'annual';

export type ProviderCategory = 'Sandbox' | 'Payroll' | 'Open Banking';

export interface IncomeProviderPublic {
  id: string;
  name: string;
  category: ProviderCategory;
  domain: string;
  description: string;
  monthlyParsePath: string;
  annualParsePath: string;
  supportsDemo: boolean;
}

export interface ThresholdTier {
  id: string;
  label: string;
  shortLabel: string;
  amountUSD: number;
  useCase: string;
}

export interface AttestationEnvelope {
  protocol: 'primus-zktls';
  mode: 'live-mpc' | 'demo-hmac';
  parsePath: string;
  parseType: 'json';
  providerDomain: string;
  requestHash: string;
  conditionEvaluated: string;
  thresholdSatisfied: boolean;
  recipient: string;
  timestamp: number;
  attestors: string[];
  signature: string;
}

export interface OnChainAnchor {
  status: 'anchored' | 'simulated';
  chainId: string;
  chainName: string;
  contractAddress: string;
  txHash: string;
  blockNumber: number;
  anchoredAt: string;
  explorerUrl?: string;
}

export interface IncomeProofRecord {
  id: string;
  proofHash: string;
  redactedWorkerId: string;
  workerCommitment: string;
  mode: ProofMode;
  thresholdUSD: number;
  tierLabel: string;
  thresholdSatisfied: boolean;
  providerId: string;
  providerName: string;
  providerCategory: ProviderCategory;
  recipientAddress: string | null;
  parsePath: string;
  issuedAt: string;
  timestamp: number;
  attestationMode: 'live-mpc' | 'demo-hmac';
  sdkVerified: boolean;
  attestation: AttestationEnvelope;
  onChain?: OnChainAnchor;
  isSample?: boolean;
}

export interface GenerateProofRequest {
  workerId: string;
  mode: ProofMode;
  thresholdUSD: number;
  tierLabel?: string;
  providerId: string;
  apiToken?: string;
  recipientAddress?: string;
  demoIncomeUSD?: number;
}

export interface VerifyCheckItem {
  label: string;
  passed: boolean;
  detail: string;
}

export interface VerifyProofResponse {
  valid: boolean;
  status: 'verified' | 'tampered' | 'hash-only' | 'invalid';
  reason: string;
  checks: VerifyCheckItem[];
  proofSummary?: {
    proofHash: string;
    redactedWorkerId: string;
    mode: ProofMode;
    thresholdUSD: number;
    tierLabel: string;
    thresholdSatisfied: boolean;
    providerName: string;
    recipientAddress: string | null;
    issuedAt: string;
    attestationMode: 'live-mpc' | 'demo-hmac';
    parsePath: string;
  };
}
