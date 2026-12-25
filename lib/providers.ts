import type { IncomeProviderPublic, ProofMode, ThresholdTier } from './types';

export interface IncomeProviderServer extends IncomeProviderPublic {
  endpointUrl: string;
  sampleMonthlyUSD: number;
  sampleAnnualUSD: number;
}

export const INCOME_PROVIDERS: IncomeProviderServer[] = [
  {
    id: 'primus-demo-payroll',
    name: 'Demo Payroll Sandbox',
    category: 'Sandbox',
    domain: 'sandbox.payroll.primuslabs.local',
    description: 'Deterministic payroll fixture for testing threshold proofs without live API credentials.',
    endpointUrl: 'https://sandbox.payroll.primuslabs.local/v1/income/summary',
    monthlyParsePath: '$.monthlyIncomeUSD',
    annualParsePath: '$.annualIncomeUSD',
    supportsDemo: true,
    sampleMonthlyUSD: 6200,
    sampleAnnualUSD: 74400,
  },
  {
    id: 'adp-workforce',
    name: 'ADP Workforce Now',
    category: 'Payroll',
    domain: 'api.adp.com',
    description: 'Enterprise payroll earnings statement endpoint with verified TLS certificate chain.',
    endpointUrl: 'https://api.adp.com/payroll/v1/workers/income-summary',
    monthlyParsePath: '$.monthlyIncomeUSD',
    annualParsePath: '$.annualIncomeUSD',
    supportsDemo: false,
    sampleMonthlyUSD: 5800,
    sampleAnnualUSD: 69600,
  },
  {
    id: 'gusto-payroll',
    name: 'Gusto Embedded Payroll',
    category: 'Payroll',
    domain: 'api.gusto.com',
    description: 'Direct compensation feed for W-2 employees and salaried contractors.',
    endpointUrl: 'https://api.gusto.com/v1/employees/compensation/summary',
    monthlyParsePath: '$.monthlyIncomeUSD',
    annualParsePath: '$.annualIncomeUSD',
    supportsDemo: false,
    sampleMonthlyUSD: 4900,
    sampleAnnualUSD: 58800,
  },
  {
    id: 'plaid-income',
    name: 'Plaid Income API',
    category: 'Open Banking',
    domain: 'production.plaid.com',
    description: 'Aggregated bank deposit verification covering multi-source household income.',
    endpointUrl: 'https://production.plaid.com/credit/payroll_income/get',
    monthlyParsePath: '$.monthlyIncomeUSD',
    annualParsePath: '$.annualIncomeUSD',
    supportsDemo: false,
    sampleMonthlyUSD: 7400,
    sampleAnnualUSD: 88800,
  },
  {
    id: 'deel-contractor',
    name: 'Deel Global Payroll',
    category: 'Payroll',
    domain: 'api.letsdeel.com',
    description: 'Cross-border contractor and EOR payout verification for visa and rental checks.',
    endpointUrl: 'https://api.letsdeel.com/rest/v2/income/attestation',
    monthlyParsePath: '$.monthlyIncomeUSD',
    annualParsePath: '$.annualIncomeUSD',
    supportsDemo: false,
    sampleMonthlyUSD: 5250,
    sampleAnnualUSD: 63000,
  },
];

export const ALLOWED_PROVIDER_HOSTS = new Set(
  INCOME_PROVIDERS.map((provider) => provider.domain)
);

export function getPublicProviders(): IncomeProviderPublic[] {
  return INCOME_PROVIDERS.map((p) => ({
    id: p.id,
    name: p.name,
    category: p.category,
    domain: p.domain,
    description: p.description,
    monthlyParsePath: p.monthlyParsePath,
    annualParsePath: p.annualParsePath,
    supportsDemo: p.supportsDemo,
  }));
}

export function findProviderById(id: string): IncomeProviderServer | undefined {
  return INCOME_PROVIDERS.find((p) => p.id === id);
}

export const MONTHLY_TIERS: ThresholdTier[] = [
  { id: 'm-1500', label: '≥ $1,500 / mo', shortLabel: '$1.5k/mo', amountUSD: 1500, useCase: 'Entry credit & student housing' },
  { id: 'm-3000', label: '≥ $3,000 / mo', shortLabel: '$3k/mo', amountUSD: 3000, useCase: 'Standard apartment lease' },
  { id: 'm-5000', label: '≥ $5,000 / mo', shortLabel: '$5k/mo', amountUSD: 5000, useCase: 'Prime rental & auto finance' },
  { id: 'm-8000', label: '≥ $8,000 / mo', shortLabel: '$8k/mo', amountUSD: 8000, useCase: 'Premium credit & residency' },
];

export const ANNUAL_TIERS: ThresholdTier[] = [
  { id: 'a-18000', label: '≥ $18,000 / yr', shortLabel: '$18k/yr', amountUSD: 18000, useCase: 'Entry credit & student visa' },
  { id: 'a-36000', label: '≥ $36,000 / yr', shortLabel: '$36k/yr', amountUSD: 36000, useCase: 'Standard rental qualification' },
  { id: 'a-60000', label: '≥ $60,000 / yr', shortLabel: '$60k/yr', amountUSD: 60000, useCase: 'Digital nomad & work visa' },
  { id: 'a-96000', label: '≥ $96,000 / yr', shortLabel: '$96k/yr', amountUSD: 96000, useCase: 'Jumbo credit & mortgage pre-check' },
];

export function getTiersForMode(mode: ProofMode): ThresholdTier[] {
  return mode === 'monthly' ? MONTHLY_TIERS : ANNUAL_TIERS;
}

export function formatTierLabel(mode: ProofMode, thresholdUSD: number): string {
  const formatted = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(thresholdUSD);
  return mode === 'monthly' ? `≥ ${formatted} / mo` : `≥ ${formatted} / yr`;
}

export function redactWorkerId(rawId: string): string {
  const cleaned = rawId.trim().toUpperCase();
  if (!cleaned) return 'ID-••••';
  if (cleaned.length <= 4) {
    return `${cleaned[0] ?? '•'}•••`;
  }
  const prefixMatch = cleaned.match(/^([A-Z]{2,5}-)/);
  const tail = cleaned.slice(-2);
  if (prefixMatch) {
    const prefix = prefixMatch[1];
    const bodyLen = Math.max(3, Math.min(6, cleaned.length - prefix.length - 2));
    return `${prefix}${'•'.repeat(bodyLen)}${tail}`;
  }
  return `${cleaned.slice(0, 2)}${'•'.repeat(Math.max(3, Math.min(6, cleaned.length - 4)))}${tail}`;
}

export function getParsePath(provider: IncomeProviderPublic, mode: ProofMode): string {
  return mode === 'monthly' ? provider.monthlyParsePath : provider.annualParsePath;
}

/**
 * Safely extracts a numeric field from a JSON object using a strict dot-notation JSONPath
 * (e.g. `$.monthlyIncomeUSD` or `$.annualIncomeUSD`). Avoids eval or arbitrary expression execution.
 */
export function extractNumericByParsePath(payload: unknown, parsePath: string): number | null {
  if (!parsePath.startsWith('$.')) return null;
  const segments = parsePath.slice(2).split('.').filter(Boolean);
  let cursor: unknown = payload;
  for (const segment of segments) {
    if (!/^[a-zA-Z0-9_]+$/.test(segment)) return null;
    if (cursor === null || typeof cursor !== 'object' || !(segment in cursor)) {
      return null;
    }
    cursor = (cursor as Record<string, unknown>)[segment];
  }
  if (typeof cursor === 'number' && Number.isFinite(cursor)) {
    return cursor;
  }
  if (typeof cursor === 'string') {
    const parsed = Number(cursor);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

export function isValidEvmAddress(address: string): boolean {
  return /^0x[a-fA-F0-9]{40}$/.test(address.trim());
}

export function formatShortAddress(address: string): string {
  if (!address || address.length < 10) return address;
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

export function formatShortHash(hash: string): string {
  if (!hash || hash.length < 14) return hash;
  return `${hash.slice(0, 10)}…${hash.slice(-8)}`;
}
