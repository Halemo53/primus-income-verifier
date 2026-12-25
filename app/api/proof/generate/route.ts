import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { generateIncomeProof } from '@/lib/primus-server';
import { ALLOWED_PROVIDER_HOSTS, INCOME_PROVIDERS, isValidEvmAddress } from '@/lib/providers';

const allowedProviderIds = INCOME_PROVIDERS.map((p) => p.id) as [string, ...string[]];

const generateSchema = z.object({
  workerId: z.string().trim().min(3, 'Enter at least 3 characters for your Worker / User ID.').max(64),
  mode: z.enum(['monthly', 'annual']),
  thresholdUSD: z.number().finite().min(100, 'Threshold must be at least $100.').max(10_000_000),
  tierLabel: z.string().trim().max(64).optional(),
  providerId: z.enum(allowedProviderIds),
  apiToken: z.string().max(512).optional(),
  recipientAddress: z
    .string()
    .trim()
    .optional()
    .refine((val) => !val || isValidEvmAddress(val), {
      message: 'Recipient EVM address must start with 0x followed by 40 hex characters.',
    }),
  demoIncomeUSD: z.number().finite().min(100).max(20_000_000).optional(),
});

export async function POST(req: NextRequest) {
  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const parsed = generateSchema.safeParse(rawBody);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      { error: firstIssue?.message ?? 'Invalid proof generation request.' },
      { status: 400 }
    );
  }

  // Extra safeguard: ensure allowlist set is non-empty and matches provider config
  if (ALLOWED_PROVIDER_HOSTS.size === 0) {
    return NextResponse.json({ error: 'No income providers are currently configured.' }, { status: 500 });
  }

  try {
    const proof = await generateIncomeProof(parsed.data);
    return NextResponse.json(
      { proof },
      {
        status: 200,
        headers: { 'Cache-Control': 'no-store' },
      }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to generate income attestation.';
    return NextResponse.json({ error: message }, { status: 422 });
  }
}
