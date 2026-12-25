import { NextResponse } from 'next/server';

/**
 * Returns non-sensitive runtime mode flags so the UI can display
 * accurate Testnet / Demo Mode banners without exposing any secrets.
 */
export async function GET() {
  const explicitMockPrimus = process.env.MOCK_PRIMUS?.toLowerCase();
  const hasPrimusCreds = Boolean(
    process.env.PRIMUS_APP_ID?.trim() && process.env.PRIMUS_APP_SECRET?.trim()
  );
  const mockPrimus =
    explicitMockPrimus === 'true' ? true : explicitMockPrimus === 'false' ? false : !hasPrimusCreds;

  const explicitMockChain = process.env.MOCK_CHAIN?.toLowerCase();
  const hasContract = Boolean(process.env.NEXT_PUBLIC_REGISTRY_CONTRACT_ADDRESS?.trim());
  const mockChain =
    explicitMockChain === 'true' ? true : explicitMockChain === 'false' ? false : !hasContract;

  return NextResponse.json(
    { mockPrimus, mockChain },
    { status: 200, headers: { 'Cache-Control': 'no-store' } }
  );
}
