"use client";

import { Wallet, Lock, ShieldCheck, TrendingUp } from "lucide-react";
import styles from "./Wallet.module.css";
import { formatCurrency } from "@/app/integrations/utils/currency";

interface WalletSummaryProps {
  data: {
    availableBalance: number;
    lockedBalance: number;
    pendingPayout: number;
    totalEarned: number;
    balance: number;
  };
  role?: "INVESTOR" | "PARTNER";
  currency?: string;
}

export default function WalletSummary({
  data,
  role = "INVESTOR",
  currency = "SAR",
}: WalletSummaryProps) {
  const isPartner = role === "PARTNER";
  const available = Math.max(0, Number(data?.availableBalance) || 0);
  const locked = Math.max(0, Number(data?.lockedBalance) || 0);
  const pendingPayout = Math.max(0, Number(data?.pendingPayout) || 0);
  const totalEarned = Math.max(0, Number(data?.totalEarned) || 0);
  const totalValue = available + locked;

  const summaryCards = [
    {
      label: "Available Funds",
      value: formatCurrency(available, currency),
      icon: <Wallet size={18} color="#059669" />,
      highlight: true,
      description: isPartner
        ? pendingPayout > 0
          ? `Settled revenue • ${formatCurrency(pendingPayout, currency)} payout in-flight`
          : "Settled revenue ready for payout"
        : "Ready to invest or withdraw",
    },
    {
      label: isPartner ? "Escrow (Incoming)" : "Locked (Escrow)",
      value: formatCurrency(locked, currency),
      icon: <Lock size={18} color="#d97706" />,
      highlight: false,
      isLocked: true,
      description: isPartner
        ? "Awaiting trade settlement"
        : "Secured in active trades",
    },
    {
      label: isPartner ? "Account Liquidity" : "Total Portfolio",
      value: formatCurrency(totalValue, currency),
      icon: <ShieldCheck size={18} color="#059669" />,
      highlight: false,
      description: "Combined value across all states",
    },
    {
      label: isPartner ? "Total Revenue" : "Total Earned",
      value: formatCurrency(totalEarned, currency),
      icon: <TrendingUp size={18} color="#059669" />,
      highlight: false,
      description: isPartner
        ? "Lifetime asset sales & yield"
        : "Lifetime returns & profit",
    },
  ];

  return (
    <div className={styles.summary}>
      {summaryCards.map((card, idx) => (
        <div
          key={idx}
          className={`${styles.card} ${card.highlight ? styles.highlightCard : ""} ${card.isLocked ? styles.lockedCard : ""}`}
        >
          <div className={styles.cardTopRow}>
            <span className={styles.label}>{card.label}</span>
            <div className={styles.cardIcon}>{card.icon}</div>
          </div>
          <strong className={styles.value}>{card.value}</strong>
          <small className={styles.cardDescription}>{card.description}</small>
        </div>
      ))}
    </div>
  );
}
