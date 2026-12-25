'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  FileCode2,
  ListChecks,
  Menu,
  PlusCircle,
  SearchCheck,
  Wallet,
  X,
  ArrowRightLeft,
  Copy,
  Check,
  LogOut,
} from 'lucide-react';
import { Logo } from './Logo';
import { useWallet } from './wallet-context';
import { formatShortAddress } from '@/lib/providers';
import { ContractDrawer } from './contract-drawer';
import { MockBanner } from './MockBanner';
import { SiteFooter } from './site-footer';

const WORKSPACE_NAV = [
  { href: '/create', label: 'Create Proof', icon: PlusCircle },
  { href: '/verify', label: 'Verify Proof', icon: SearchCheck },
  { href: '/audit', label: 'Audit Log', icon: ListChecks },
];

const ROUTE_META: Record<string, { label: string }> = {
  '/create': { label: 'Create Proof' },
  '/verify': { label: 'Verify Proof' },
  '/audit': { label: 'Audit Log' },
};

export function WorkspaceSidebarShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    address,
    isOnBnbTestnet,
    hasInjectedWallet,
    connecting,
    error,
    connect,
    switchToBnb,
    disconnect,
    clearError,
  } = useWallet();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [walletDialogOpen, setWalletDialogOpen] = useState(false);
  const [contractOpen, setContractOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const currentLabel = ROUTE_META[pathname]?.label ?? 'Workspace';

  const handleWalletClick = async () => {
    if (address || !hasInjectedWallet) {
      setWalletDialogOpen(true);
      return;
    }
    await connect();
  };

  const handleCopyAddress = async () => {
    if (!address) return;
    await navigator.clipboard.writeText(address);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0A0A0A] border-r border-white/[0.08]">
      {/* Logo */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-white/[0.08]">
        <Link
          href="/"
          onClick={() => setMobileMenuOpen(false)}
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316]/35 rounded-md"
        >
          <Logo size="sm" />
        </Link>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close sidebar"
          className="lg:hidden p-1.5 rounded-md text-[#A3A3A3] hover:text-[#F5F5F5] cursor-pointer"
        >
          <X className="w-4 h-4" strokeWidth={1.5} />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-5 space-y-1" aria-label="Workspace">
        <p className="px-3 mb-2 font-mono-tabular text-[10px] uppercase tracking-[0.14em] text-[#737373]">
          Verification Suite
        </p>
        {WORKSPACE_NAV.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileMenuOpen(false)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors duration-200 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316]/35 ${
                active
                  ? 'bg-[#F97316]/[0.12] text-[#F97316] border border-[#F97316]/30'
                  : 'text-[#A3A3A3] hover:text-[#F5F5F5] hover:bg-white/[0.04] border border-transparent'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" strokeWidth={1.75} />
              {item.label}
            </Link>
          );
        })}

        <div className="pt-5 mt-5 border-t border-white/[0.08]">
          <p className="px-3 mb-2 font-mono-tabular text-[10px] uppercase tracking-[0.14em] text-[#737373]">
            Registry
          </p>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              setContractOpen(true);
            }}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-[#A3A3A3] hover:text-[#F5F5F5] hover:bg-white/[0.04] transition-colors cursor-pointer whitespace-nowrap"
          >
            <FileCode2 className="w-4 h-4 shrink-0" strokeWidth={1.5} />
            Contract Source
          </button>
        </div>
      </nav>

      {/* Bottom wallet & Testnet / Demo Mode indicator */}
      <div className="p-4 border-t border-white/[0.08] space-y-3">
        <button
          type="button"
          onClick={() => void handleWalletClick()}
          disabled={connecting}
          className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg border border-white/[0.12] bg-[#121212] text-xs font-medium text-[#F5F5F5] hover:border-[#F97316]/60 hover:bg-[#161616] transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316]/35"
        >
          <Wallet className="w-3.5 h-3.5 text-[#F97316]" strokeWidth={1.75} />
          {connecting
            ? 'Connecting…'
            : address
              ? formatShortAddress(address)
              : 'Connect Wallet'}
        </button>

        <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#121212] border border-white/[0.08]">
          <span className="font-mono-tabular text-[11px] font-medium text-[#FDBA74]">
            Testnet
          </span>
          <span className="text-[11px] text-[#737373]">/</span>
          <span className="font-mono-tabular text-[11px] font-medium text-[#A3A3A3]">
            Demo Mode
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#050505] text-[#F5F5F5]">
      {/* Desktop persistent left sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile sidebar drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[82vw] h-full">{sidebarContent}</aside>
        </div>
      )}

      {/* Main workspace column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top breadcrumb bar */}
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 lg:px-8 border-b border-white/[0.08] bg-[#0A0A0A]/95 backdrop-blur-sm flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open workspace navigation"
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg border border-white/[0.1] bg-[#121212] text-[#F5F5F5] cursor-pointer shrink-0"
            >
              <Menu className="w-4 h-4" strokeWidth={1.5} />
            </button>
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs sm:text-sm min-w-0">
              <Link href="/" className="text-[#A3A3A3] hover:text-[#F5F5F5] transition-colors whitespace-nowrap">
                Primus Income
              </Link>
              <span className="text-[#525252]">/</span>
              <span className="font-medium text-[#F5F5F5] truncate">{currentLabel}</span>
            </nav>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden sm:inline-block font-mono-tabular text-[11px] text-[#FDBA74] px-2.5 py-1 rounded-md bg-[#F97316]/[0.12] border border-[#F97316]/25 whitespace-nowrap">
              {address
                ? isOnBnbTestnet
                  ? 'BNB Testnet'
                  : 'Switch Network'
                : 'BNB Testnet · 0x61'}
            </span>
          </div>
        </header>

        <MockBanner />

        <main className="flex-1">{children}</main>

        <SiteFooter />
      </div>

      {/* Wallet status modal */}
      {walletDialogOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ws-wallet-dialog-title"
        >
          <div className="w-full max-w-md rounded-xl border border-white/[0.1] bg-[#121212] p-6">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-white/[0.08]">
              <div>
                <h2 id="ws-wallet-dialog-title" className="text-lg font-semibold text-[#F5F5F5]">
                  {address ? 'Wallet Connected' : 'BNB Chain Testnet Wallet'}
                </h2>
                <p className="mt-1 text-sm text-[#A3A3A3]">
                  Optional on-chain anchoring for IncomeProofRegistry proof hashes.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  clearError();
                  setWalletDialogOpen(false);
                }}
                aria-label="Close wallet dialog"
                className="p-1.5 rounded-lg text-[#A3A3A3] hover:text-[#F5F5F5] hover:bg-white/[0.06] cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>

            {error && (
              <div className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-300">
                {error}
              </div>
            )}

            {address ? (
              <div className="mt-5 space-y-4">
                <div className="pb-4 border-b border-white/[0.08]">
                  <p className="text-xs font-medium text-[#A3A3A3]">Account Address</p>
                  <div className="mt-1.5 flex items-center justify-between gap-3">
                    <span className="font-mono-tabular text-sm text-[#F5F5F5] break-all">
                      {address}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopyAddress()}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-white/[0.12] text-[#F5F5F5] hover:bg-white/[0.06] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {copied ? (
                        <Check className="w-3.5 h-3.5 text-[#F97316]" strokeWidth={1.75} />
                      ) : (
                        <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                      )}
                      {copied ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </div>

                <div className="pb-4 border-b border-white/[0.08]">
                  <p className="text-xs font-medium text-[#A3A3A3]">Active Network</p>
                  <p className="mt-1 text-sm text-[#F5F5F5]">
                    {isOnBnbTestnet
                      ? 'BNB Smart Chain Testnet (chainId 0x61)'
                      : 'Other EVM network'}
                  </p>
                  {!isOnBnbTestnet && (
                    <button
                      type="button"
                      onClick={() => void switchToBnb()}
                      className="mt-2.5 inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg bg-[#F97316] text-[#050505] hover:bg-[#EA580C] transition-colors cursor-pointer"
                    >
                      <ArrowRightLeft className="w-3.5 h-3.5" strokeWidth={1.75} />
                      Switch to BNB Testnet
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-between gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setWalletDialogOpen(false);
                      setContractOpen(true);
                    }}
                    className="inline-flex items-center gap-2 text-sm font-medium text-[#A3A3A3] hover:text-[#F5F5F5] cursor-pointer"
                  >
                    <FileCode2 className="w-4 h-4" strokeWidth={1.5} />
                    View Contract
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      disconnect();
                      setWalletDialogOpen(false);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg border border-white/[0.12] text-[#F5F5F5] hover:bg-white/[0.06] cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" strokeWidth={1.5} />
                    Disconnect
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-5 space-y-4">
                <p className="text-sm text-[#A3A3A3] leading-relaxed">
                  No browser wallet (MetaMask or EIP-1193 provider) was detected in this window.
                  You can still generate, share, verify, and simulate BNB Chain Testnet registry
                  anchoring in Demo Mode without a wallet.
                </p>
                <div className="flex items-center justify-between gap-3 pt-2 border-t border-white/[0.08]">
                  <button
                    type="button"
                    onClick={() => {
                      setWalletDialogOpen(false);
                      setContractOpen(true);
                    }}
                    className="inline-flex items-center gap-2 text-sm font-medium text-[#A3A3A3] hover:text-[#F5F5F5] cursor-pointer"
                  >
                    <FileCode2 className="w-4 h-4" strokeWidth={1.5} />
                    Inspect Contract
                  </button>
                  <button
                    type="button"
                    onClick={() => setWalletDialogOpen(false)}
                    className="px-4 py-2 text-sm font-medium rounded-lg bg-[#F97316] text-[#050505] hover:bg-[#EA580C] transition-colors cursor-pointer"
                  >
                    Continue
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <ContractDrawer open={contractOpen} onClose={() => setContractOpen(false)} />
    </div>
  );
}
