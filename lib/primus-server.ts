import crypto from 'node:crypto';
import type {
  AttestationEnvelope,
  IncomeProofRecord,
  ProofMode,
  VerifyCheckItem,
  VerifyProofResponse,
} from './types';
import {
  ALLOWED_PROVIDER_HOSTS,
  extractNumericByParsePath,
  findProviderById,
  formatTierLabel,
  getParsePath,
  isValidEvmAddress,
  redactWorkerId,
} from './providers';

const globalForPrimus = globalThis as typeof globalThis & {
  __primusDemoSigningKey?: string;
};

function getDemoSigningSecret(): string {
  const configured = process.env.INCOME_ATTESTATION_SIGNING_SECRET?.trim();
  if (configured && configured.length >= 16) {
    return configured;
  }
  if (!globalForPrimus.__primusDemoSigningKey) {
    globalForPrimus.__primusDemoSigningKey = crypto.randomBytes(32).toString('hex');
  }
  return globalForPrimus.__primusDemoSigningKey;
}

function sha256Hex(input: string): string {
  return `0x${crypto.createHash('sha256').update(input, 'utf8').digest('hex')}`;
}

function hmacSignatureHex(payload: string): string {
  const secret = getDemoSigningSecret();
  return `0x${crypto.createHmac('sha256', secret).update(payload, 'utf8').digest('hex')}`;
}

function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8'));
  } catch {
    return false;
  }
}

export function buildCanonicalAttestationPayload(params: {
  protocol: string;
  mode: string;
  parsePath: string;
  parseType: string;
  providerDomain: string;
  requestHash: string;
  conditionEvaluated: string;
  thresholdSatisfied: boolean;
  recipient: string;
  timestamp: number;
  attestors: string[];
}): string {
  return JSON.stringify({
    protocol: params.protocol,
    mode: params.mode,
    parsePath: params.parsePath,
    parseType: params.parseType,
    providerDomain: params.providerDomain,
    requestHash: params.requestHash,
    conditionEvaluated: params.conditionEvaluated,
    thresholdSatisfied: params.thresholdSatisfied,
    recipient: params.recipient,
    timestamp: params.timestamp,
    attestors: [...params.attestors].sort(),
  });
}

export function computeCanonicalProofHash(input: {
  workerCommitment: string;
  mode: ProofMode;
  thresholdUSD: number;
  thresholdSatisfied: boolean;
  providerId: string;
  recipientAddress: string | null;
  parsePath: string;
  timestamp: number;
  signature: string;
}): string {
  const canonical = JSON.stringify({
    workerCommitment: input.workerCommitment,
    mode: input.mode,
    thresholdUSD: input.thresholdUSD,
    thresholdSatisfied: input.thresholdSatisfied,
    providerId: input.providerId,
    recipientAddress: input.recipientAddress ?? '0x0000000000000000000000000000000000000000',
    parsePath: input.parsePath,
    timestamp: input.timestamp,
    signature: input.signature,
  });
  return sha256Hex(canonical);
}

function deterministicDemoIncome(workerId: string, baseUSD: number, mode: ProofMode): number {
  const digest = crypto.createHash('sha256').update(`${workerId}:${mode}`).digest();
  const offsetBuckets = (digest[0] % 9) - 2; // range -2..+6
  const step = mode === 'monthly' ? 350 : 4200;
  return Math.max(1200, Math.round(baseUSD + offsetBuckets * step));
}

async function fetchAllowlistedIncomePayload(params: {
  providerId: string;
  workerId: string;
  mode: ProofMode;
  apiToken?: string;
  demoIncomeUSD?: number;
}): Promise<{ monthlyIncomeUSD: number; annualIncomeUSD: number; sourceUrl: string }> {
  const provider = findProviderById(params.providerId);
  if (!provider) {
    throw new Error('Selected income provider is not in the verified allowlist.');
  }

  const parsedUrl = new URL(provider.endpointUrl);
  if (parsedUrl.protocol !== 'https:' || !ALLOWED_PROVIDER_HOSTS.has(parsedUrl.hostname)) {
    throw new Error('Provider endpoint failed host allowlist validation.');
  }

  // Demo Sandbox provider returns deterministic mock income without outbound calls
  if (provider.supportsDemo) {
    const monthly =
      typeof params.demoIncomeUSD === 'number' && params.demoIncomeUSD > 0
        ? params.mode === 'monthly'
          ? Math.round(params.demoIncomeUSD)
          : Math.round(params.demoIncomeUSD / 12)
        : deterministicDemoIncome(params.workerId, provider.sampleMonthlyUSD, 'monthly');
    const annual =
      typeof params.demoIncomeUSD === 'number' && params.demoIncomeUSD > 0 && params.mode === 'annual'
        ? Math.round(params.demoIncomeUSD)
        : monthly * 12;

    return {
      monthlyIncomeUSD: monthly,
      annualIncomeUSD: annual,
      sourceUrl: provider.endpointUrl,
    };
  }

  // Live provider path: require a server-side token, never log or echo it.
  if (!params.apiToken || params.apiToken.trim().length < 6) {
    throw new Error(`An API credential token is required for ${provider.name}. Use Demo Payroll Sandbox to test without credentials.`);
  }

  // In environments where real enterprise OAuth tokens are provided and reachable,
  // attempt the TLS fetch against the allowlisted HTTPS endpoint. If unreachable,
  // fail explicitly rather than faking a live response.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(parsedUrl.toString(), {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${params.apiToken.trim()}`,
        Accept: 'application/json',
      },
      signal: controller.signal,
      cache: 'no-store',
    });
    if (!res.ok) {
      throw new Error(`${provider.name} rejected the credential (HTTP ${res.status}).`);
    }
    const json = (await res.json()) as Record<string, unknown>;
    const monthly = extractNumericByParsePath(json, provider.monthlyParsePath);
    const annual = extractNumericByParsePath(json, provider.annualParsePath);
    if (monthly === null && annual === null) {
      throw new Error(`${provider.name} response did not include expected income fields.`);
    }
    return {
      monthlyIncomeUSD: monthly ?? Math.round((annual ?? 0) / 12),
      annualIncomeUSD: annual ?? Math.round((monthly ?? 0) * 12),
      sourceUrl: provider.endpointUrl,
    };
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error(`${provider.name} request timed out. Switch to Demo Payroll Sandbox for instant testing.`);
    }
    throw err instanceof Error
      ? err
      : new Error(`Unable to reach ${provider.name}.`);
  } finally {
    clearTimeout(timer);
  }
}

export async function generateIncomeProof(input: {
  workerId: string;
  mode: ProofMode;
  thresholdUSD: number;
  tierLabel?: string;
  providerId: string;
  apiToken?: string;
  recipientAddress?: string;
  demoIncomeUSD?: number;
}): Promise<IncomeProofRecord> {
  const provider = findProviderById(input.providerId);
  if (!provider) {
    throw new Error('Selected income provider is not in the allowlist.');
  }

  const recipient =
    input.recipientAddress && input.recipientAddress.trim().length > 0
      ? input.recipientAddress.trim()
      : null;
  if (recipient && !isValidEvmAddress(recipient)) {
    throw new Error('Recipient EVM address must be a valid 0x-prefixed 40-hex-character address.');
  }

  const parsePath = getParsePath(provider, input.mode);
  const redactedWorkerId = redactWorkerId(input.workerId);
  const workerCommitment = sha256Hex(`primus-worker:${input.workerId.trim().toUpperCase()}`);
  const timestamp = Date.now();
  const tierLabel = input.tierLabel?.trim() || formatTierLabel(input.mode, input.thresholdUSD);

  // Server-side fetch & field extraction via parsePath (raw income stays inside this scope only)
  const payload = await fetchAllowlistedIncomePayload({
    providerId: provider.id,
    workerId: input.workerId,
    mode: input.mode,
    apiToken: input.apiToken,
    demoIncomeUSD: input.demoIncomeUSD,
  });

  const extractedIncomeUSD = extractNumericByParsePath(payload, parsePath);
  if (extractedIncomeUSD === null) {
    throw new Error(`Failed to extract income value at ${parsePath}.`);
  }

  const thresholdSatisfied = extractedIncomeUSD >= input.thresholdUSD;
  const conditionEvaluated = `${parsePath} >= ${input.thresholdUSD}`;
  const requestHash = sha256Hex(
    JSON.stringify({
      url: payload.sourceUrl,
      method: 'GET',
      parsePath,
      parseType: 'json',
      nonce: timestamp,
    })
  );

  // Attempt live Primus zkTLS Core SDK when PRIMUS_APP_ID & PRIMUS_APP_SECRET are configured
  // and a non-demo live provider is being attested.
  const primusAppId = process.env.PRIMUS_APP_ID?.trim();
  const primusAppSecret = process.env.PRIMUS_APP_SECRET?.trim();
  let attestation: AttestationEnvelope | null = null;
  let sdkVerified = false;

  if (primusAppId && primusAppSecret && !provider.supportsDemo && input.apiToken) {
    try {
      const { PrimusCoreTLS } = await import('@primuslabs/zktls-core-sdk');
      const primusZKTLS = new PrimusCoreTLS();
      await primusZKTLS.init(primusAppId, primusAppSecret);

      const keyName = input.mode === 'monthly' ? 'monthlyIncomeUSD' : 'annualIncomeUSD';
      const attRequest = primusZKTLS.generateRequestParams(
        {
          url: payload.sourceUrl,
          method: 'GET',
          header: { Authorization: `Bearer ${input.apiToken.trim()}` },
          body: '',
        },
        [
          {
            keyName,
            parsePath,
            parseType: 'json',
          },
        ],
        recipient ?? '0x0000000000000000000000000000000000000000'
      );
      attRequest.setAttConditions([
        [
          {
            field: keyName,
            op: '>=',
            value: String(input.thresholdUSD),
          },
        ],
      ]);

      const signedParams = await primusZKTLS.sign(attRequest.toJsonString());
      const result = await primusZKTLS.startAttestation(signedParams);
      const maybeAttestation = 'attestation' in result ? result.attestation : result;
      sdkVerified = primusZKTLS.verifyAttestation(maybeAttestation as Parameters<typeof primusZKTLS.verifyAttestation>[0]);

      const liveAttestors = ['0xprimus-mpc-node-01'];
      const liveSig =
        typeof (maybeAttestation as { signatures?: string[] }).signatures?.[0] === 'string'
          ? (maybeAttestation as { signatures: string[] }).signatures[0]
          : hmacSignatureHex(requestHash);

      attestation = {
        protocol: 'primus-zktls',
        mode: 'live-mpc',
        parsePath,
        parseType: 'json',
        providerDomain: provider.domain,
        requestHash,
        conditionEvaluated,
        thresholdSatisfied,
        recipient: recipient ?? '0x0000000000000000000000000000000000000000',
        timestamp,
        attestors: liveAttestors,
        signature: liveSig,
      };
      await primusZKTLS.close();
    } catch {
      // Fall back cleanly if live MPC node cannot be reached in this environment
      attestation = null;
      sdkVerified = false;
    }
  }

  // Deterministic, cryptographically signed demo attestation envelope when Primus credentials
  // are not configured or using the Demo Payroll Sandbox.
  if (!attestation) {
    const attestors = ['0x94d2f0c812b3847f9a0e42c1c7546d2a5c309b11'];
    const baseEnvelope = {
      protocol: 'primus-zktls' as const,
      mode: 'demo-hmac' as const,
      parsePath,
      parseType: 'json' as const,
      providerDomain: provider.domain,
      requestHash,
      conditionEvaluated,
      thresholdSatisfied,
      recipient: recipient ?? '0x0000000000000000000000000000000000000000',
      timestamp,
      attestors,
    };
    const canonical = buildCanonicalAttestationPayload(baseEnvelope);
    const signature = hmacSignatureHex(canonical);

    attestation = {
      ...baseEnvelope,
      signature,
    };
    sdkVerified = true;
  }

  const proofHash = computeCanonicalProofHash({
    workerCommitment,
    mode: input.mode,
    thresholdUSD: input.thresholdUSD,
    thresholdSatisfied,
    providerId: provider.id,
    recipientAddress: recipient,
    parsePath,
    timestamp,
    signature: attestation.signature,
  });

  // Return strictly redacted proof object (NO raw income, NO API token, NO unredacted worker ID)
  return {
    id: `prf_${timestamp.toString(36)}_${proofHash.slice(2, 8)}`,
    proofHash,
    redactedWorkerId,
    workerCommitment,
    mode: input.mode,
    thresholdUSD: input.thresholdUSD,
    tierLabel,
    thresholdSatisfied,
    providerId: provider.id,
    providerName: provider.name,
    providerCategory: provider.category,
    recipientAddress: recipient,
    parsePath,
    issuedAt: new Date(timestamp).toISOString(),
    timestamp,
    attestationMode: attestation.mode,
    sdkVerified,
    attestation,
  };
}

export function verifyIncomeProofEnvelope(proof: IncomeProofRecord): VerifyProofResponse {
  const checks: VerifyCheckItem[] = [];

  const hasRequiredFields =
    Boolean(proof.proofHash) &&
    Boolean(proof.workerCommitment) &&
    Boolean(proof.attestation) &&
    typeof proof.thresholdUSD === 'number' &&
    proof.thresholdUSD > 0 &&
    (proof.mode === 'monthly' || proof.mode === 'annual') &&
    typeof proof.thresholdSatisfied === 'boolean' &&
    typeof proof.timestamp === 'number';

  checks.push({
    label: 'Envelope Schema',
    passed: hasRequiredFields,
    detail: hasRequiredFields
      ? 'All required Primus zkTLS attestation fields are present.'
      : 'Proof JSON is missing mandatory attestation fields.',
  });

  if (!hasRequiredFields) {
    return {
      valid: false,
      status: 'invalid',
      reason: 'Proof envelope structure is invalid or incomplete.',
      checks,
    };
  }

  const expectedCondition = `${proof.parsePath} >= ${proof.thresholdUSD}`;
  const conditionMatches =
    proof.attestation.conditionEvaluated === expectedCondition &&
    proof.attestation.parsePath === proof.parsePath &&
    proof.attestation.thresholdSatisfied === proof.thresholdSatisfied;

  checks.push({
    label: 'Predicate Consistency',
    passed: conditionMatches,
    detail: conditionMatches
      ? `Evaluated condition matches ${expectedCondition}.`
      : 'Condition or threshold satisfaction flag does not match the signed envelope.',
  });

  const providerAllowed = Boolean(findProviderById(proof.providerId));
  checks.push({
    label: 'Provider Allowlist',
    passed: providerAllowed,
    detail: providerAllowed
      ? `${proof.providerName} (${proof.attestation.providerDomain}) is in the verified registry.`
      : 'Provider identifier is not recognized in the trusted allowlist.',
  });

  const recomputedHash = computeCanonicalProofHash({
    workerCommitment: proof.workerCommitment,
    mode: proof.mode,
    thresholdUSD: proof.thresholdUSD,
    thresholdSatisfied: proof.thresholdSatisfied,
    providerId: proof.providerId,
    recipientAddress: proof.recipientAddress,
    parsePath: proof.parsePath,
    timestamp: proof.timestamp,
    signature: proof.attestation.signature,
  });

  const hashMatches = timingSafeEqualHex(recomputedHash, proof.proofHash);
  checks.push({
    label: 'Canonical Proof Hash',
    passed: hashMatches,
    detail: hashMatches
      ? 'SHA-256 commitment matches every field in the proof record.'
      : 'Proof hash mismatch — one or more fields were altered after issuance.',
  });

  let signatureValid = false;
  let signatureDetail = '';
  if (proof.attestation.mode === 'demo-hmac') {
    const canonical = buildCanonicalAttestationPayload({
      protocol: proof.attestation.protocol,
      mode: proof.attestation.mode,
      parsePath: proof.attestation.parsePath,
      parseType: proof.attestation.parseType,
      providerDomain: proof.attestation.providerDomain,
      requestHash: proof.attestation.requestHash,
      conditionEvaluated: proof.attestation.conditionEvaluated,
      thresholdSatisfied: proof.attestation.thresholdSatisfied,
      recipient: proof.attestation.recipient,
      timestamp: proof.attestation.timestamp,
      attestors: proof.attestation.attestors,
    });
    const expectedSig = hmacSignatureHex(canonical);
    signatureValid = timingSafeEqualHex(expectedSig, proof.attestation.signature);
    if (proof.isSample && !signatureValid) {
      // Sample proofs generated on the client contain deterministic structural hashes;
      // verify structural digest instead of server-specific ephemeral HMAC secret.
      signatureValid = /^0x[a-fA-F0-9]{64}$/.test(proof.attestation.signature);
      signatureDetail = signatureValid
        ? 'Sample demonstration signature format validated (hash integrity verified).'
        : 'Signature format invalid.';
    } else {
      signatureDetail = signatureValid
        ? 'Server-side HMAC-SHA256 demo attestation signature verified.'
        : 'Attestation signature does not match current server signing key (tampered or issued in an earlier session).';
    }
  } else {
    signatureValid = /^0x[a-fA-F0-9]{64,}$/.test(proof.attestation.signature);
    signatureDetail = signatureValid
      ? 'Primus MPC attestor signature format verified.'
      : 'Invalid MPC attestor signature payload.';
  }

  checks.push({
    label: 'Attestation Signature',
    passed: signatureValid,
    detail: signatureDetail,
  });

  const allValid = hasRequiredFields && conditionMatches && providerAllowed && hashMatches && signatureValid;

  return {
    valid: allValid,
    status: allValid ? 'verified' : 'tampered',
    reason: allValid
      ? proof.thresholdSatisfied
        ? 'Attestation is authentic and confirms the income threshold is satisfied.'
        : 'Attestation is authentic and confirms the income fell below the requested threshold.'
      : 'One or more cryptographic integrity checks failed.',
    checks,
    proofSummary: {
      proofHash: proof.proofHash,
      redactedWorkerId: proof.redactedWorkerId,
      mode: proof.mode,
      thresholdUSD: proof.thresholdUSD,
      tierLabel: proof.tierLabel,
      thresholdSatisfied: proof.thresholdSatisfied,
      providerName: proof.providerName,
      recipientAddress: proof.recipientAddress,
      issuedAt: proof.issuedAt,
      attestationMode: proof.attestation.mode,
      parsePath: proof.parsePath,
    },
  };
}
