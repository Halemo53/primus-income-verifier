import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { verifyIncomeProofEnvelope } from '@/lib/primus-server';
import type { IncomeProofRecord } from '@/lib/types';

const attestationSchema = z.object({
  protocol: z.literal('primus-zktls'),
  mode: z.enum(['live-mpc', 'demo-hmac']),
  parsePath: z.string().min(3),
  parseType: z.literal('json'),
  providerDomain: z.string().min(3),
  requestHash: z.string().min(10),
  conditionEvaluated: z.string().min(3),
  thresholdSatisfied: z.boolean(),
  recipient: z.string().min(10),
  timestamp: z.number().finite(),
  attestors: z.array(z.string()).min(1),
  signature: z.string().min(10),
});

const proofSchema = z.object({
  id: z.string().min(1),
  proofHash: z.string().min(10),
  redactedWorkerId: z.string().min(1),
  workerCommitment: z.string().min(10),
  mode: z.enum(['monthly', 'annual']),
  thresholdUSD: z.number().finite().positive(),
  tierLabel: z.string().min(1),
  thresholdSatisfied: z.boolean(),
  providerId: z.string().min(1),
  providerName: z.string().min(1),
  providerCategory: z.enum(['Sandbox', 'Payroll', 'Open Banking']),
  recipientAddress: z.string().nullable(),
  parsePath: z.string().min(3),
  issuedAt: z.string().min(1),
  timestamp: z.number().finite(),
  attestationMode: z.enum(['live-mpc', 'demo-hmac']),
  sdkVerified: z.boolean(),
  attestation: attestationSchema,
  isSample: z.boolean().optional(),
});

const bodySchema = z.object({
  proof: z.unknown(),
});

export async function POST(req: NextRequest) {
  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const wrapper = bodySchema.safeParse(rawBody);
  if (!wrapper.success) {
    return NextResponse.json({ error: 'Provide a proof envelope to verify.' }, { status: 400 });
  }

  const parsedProof = proofSchema.safeParse(wrapper.data.proof);
  if (!parsedProof.success) {
    const firstIssue = parsedProof.error.issues[0];
    return NextResponse.json(
      {
        valid: false,
        status: 'invalid',
        reason: `Proof JSON schema invalid: ${firstIssue?.message ?? 'missing fields'}.`,
        checks: [
          {
            label: 'Envelope Schema',
            passed: false,
            detail: `${firstIssue?.path.join('.') || 'root'}: ${firstIssue?.message ?? 'Invalid shape'}`,
          },
        ],
      },
      { status: 200 }
    );
  }

  const result = verifyIncomeProofEnvelope(parsedProof.data as IncomeProofRecord);
  return NextResponse.json(result, {
    status: 200,
    headers: { 'Cache-Control': 'no-store' },
  });
}
