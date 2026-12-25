'use client';

import React, { createContext, useCallback, useContext, useEffect, useState, useSyncExternalStore } from 'react';
import {
  BNB_TESTNET_CHAIN_ID_HEX,
  connectEvmWallet,
  ensureBnbTestnet,
  getInjectedProvider,
} from '@/lib/wallet';

const noopSubscribe = () => () => {};

interface WalletContextValue {
  address: string | null;
  chainId: string | null;
  isOnBnbTestnet: boolean;
  hasInjectedWallet: boolean;
  connecting: boolean;
  error: string | null;
  connect: () => Promise<void>;
  switchToBnb: () => Promise<void>;
  disconnect: () => void;
  clearError: () => void;
}

const WalletContext = createContext<WalletContextValue | null>(null);

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [address, setAddress] = useState<string | null>(null);
  const [chainId, setChainId] = useState<string | null>(null);
  const hasInjectedWallet = useSyncExternalStore(
    noopSubscribe,
    () => Boolean(getInjectedProvider()),
    () => false
  );
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const provider = getInjectedProvider();
    if (!provider?.on) return;

    const handleAccountsChanged = (accounts: unknown) => {
      const list = Array.isArray(accounts) ? (accounts as string[]) : [];
      setAddress(list[0] ?? null);
    };

    const handleChainChanged = (nextChain: unknown) => {
      if (typeof nextChain === 'string') {
        setChainId(nextChain.toLowerCase());
      }
    };

    provider.on('accountsChanged', handleAccountsChanged);
    provider.on('chainChanged', handleChainChanged);

    return () => {
      provider.removeListener?.('accountsChanged', handleAccountsChanged);
      provider.removeListener?.('chainChanged', handleChainChanged);
    };
  }, []);

  const connect = useCallback(async () => {
    setError(null);
    setConnecting(true);
    try {
      const result = await connectEvmWallet();
      setAddress(result.address);
      setChainId(result.chainId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to connect wallet.');
    } finally {
      setConnecting(false);
    }
  }, []);

  const switchToBnb = useCallback(async () => {
    setError(null);
    try {
      const next = await ensureBnbTestnet();
      setChainId(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to switch to BNB Chain Testnet.');
    }
  }, []);

  const disconnect = useCallback(() => {
    setAddress(null);
    setChainId(null);
    setError(null);
  }, []);

  const clearError = useCallback(() => setError(null), []);

  const isOnBnbTestnet = chainId === BNB_TESTNET_CHAIN_ID_HEX;

  return (
    <WalletContext.Provider
      value={{
        address,
        chainId,
        isOnBnbTestnet,
        hasInjectedWallet,
        connecting,
        error,
        connect,
        switchToBnb,
        disconnect,
        clearError,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet(): WalletContextValue {
  const ctx = useContext(WalletContext);
  if (!ctx) {
    throw new Error('useWallet must be used inside WalletProvider');
  }
  return ctx;
}
