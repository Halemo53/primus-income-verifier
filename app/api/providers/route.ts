import { NextResponse } from 'next/server';
import { getPublicProviders } from '@/lib/providers';

export async function GET() {
  const providers = getPublicProviders();
  return NextResponse.json({ providers }, { status: 200 });
}
