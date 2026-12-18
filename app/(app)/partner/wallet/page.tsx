"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import styles from "../components/wallet/Wallet.module.css";
import WalletSummary from "../components/wallet/WalletSummary";
import WalletActions from "../components/wallet/WalletActions";
import TransactionHistory from "../components/wallet/TransactionHistory";
import {
  getWalletTransactions,
  getWalletData,
} from "@/app/integrations/api/wallet";

interface WalletData {
  availableBalance: number;
  lockedBalance: number;
  pendingPayout: number;
  totalEarned: number;
  balance: number;
  currency: string;
}

export default function PartnerWalletPage() {
  const [wallet, setWallet] = useState<WalletData | null>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const activeRef = useRef(true);
  const inFlightRef = useRef(false);

  useEffect(() => {
    activeRef.current = true;
    return () => {
      activeRef.current = false;
    };
  }, []);

  const loadData = useCallback(async (isBackground = false) => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    if (!isBackground && activeRef.current) setLoading(true);
    try {
      const [walletRes, transRes] = await Promise.all([
        getWalletData(),
        getWalletTransactions(),
      ]);

      if (!activeRef.current) return;

      const resolvedCurrency = String((walletRes as any)?.currency || "SAR");

      const safeWallet: WalletData = {
        availableBalance: Math.max(
          0,
          Number(walletRes?.availableBalance ?? walletRes?.balance ?? 0) || 0,
        ),
        lockedBalance: Math.max(0, Number(walletRes?.lockedBalance ?? 0) || 0),
        pendingPayout: Math.max(0, Number(walletRes?.pendingPayout ?? 0) || 0),
        totalEarned: Math.max(0, Number(walletRes?.totalEarned ?? 0) || 0),
        balance: Math.max(0, Number(walletRes?.balance ?? 0) || 0),
        currency: resolvedCurrency,
      };

      setWallet(safeWallet);
      setTransactions(Array.isArray(transRes) ? transRes : []);
    } catch (err) {
      if (activeRef.current) {
        console.error("Ledger synchronization error:", err);
      }
    } finally {
      inFlightRef.current = false;
      if (!isBackground && activeRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData(false);

    const intervalId = setInterval(() => {
      void loadData(true);
    }, 10000);

    return () => clearInterval(intervalId);
  }, [loadData]);

  if (loading && !wallet) {
    return (
      <main className={styles.pageWrapper}>
        <div className={styles.syncState}>
          <div className={styles.loaderSpinner}></div>
          <span>Synchronizing Remzik Corporate Ledger...</span>
        </div>
      </main>
    );
  }

  const activeCurrency = wallet?.currency || "SAR";

  return (
    <main className={styles.pageWrapper}>
      <header className={styles.pageHeader}>
        <div className={styles.headerTitle}>
          <div className={styles.breadcrumb}>
            Remzik Protocol / Corporate Vault
          </div>
          <h1>
            Financial <span className={styles.accent}>Dashboard</span>
          </h1>
          <p>Manage asset revenue, escrowed funds, and corporate payouts.</p>
        </div>
        <div className={styles.statusBadge}>Partner Account Active</div>
      </header>

      {wallet && (
        <WalletSummary data={wallet} role="PARTNER" currency={activeCurrency} />
      )}

      <WalletActions
        onRefresh={() => void loadData(false)}
        role="PARTNER"
        currency={activeCurrency}
        availableBalance={wallet?.availableBalance ?? 0}
      />

      <TransactionHistory
        data={transactions}
        role="PARTNER"
        currency={activeCurrency}
      />
    </main>
  );
}
