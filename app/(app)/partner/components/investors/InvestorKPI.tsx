"use client";

import styles from "./styles/InvestorKPI.module.css";
import { Users, Wallet, Clock, TrendingUp } from "lucide-react";

interface InvestorKPIProps {
  investors: any[];
  withdrawals: any[];
  currency?: string;
}

const formatCompactAmount = (amount: number, currency: string) => {
  if (Math.abs(amount) >= 1_000_000) {
    return `${currency} ${(amount / 1_000_000).toFixed(2)}M`;
  }
  if (Math.abs(amount) >= 1_000) {
    return `${currency} ${(amount / 1_000).toFixed(1)}K`;
  }
  return `${currency} ${amount.toLocaleString()}`;
};

export default function InvestorKPI({
  investors = [],
  withdrawals = [],
  currency = "SAR",
}: InvestorKPIProps) {
  const uniqueInvestors = new Set(
    investors.map(
      (inv, idx) =>
        inv.investorId || inv.userId || inv.email || inv.name || idx,
    ),
  );
  const totalInvestors = uniqueInvestors.size;

  const totalInvested = investors.reduce((sum, inv) => {
    const val = Number(inv.invested ?? inv.amount ?? inv.totalInvested ?? 0);
    return sum + (Number.isFinite(val) ? val : 0);
  }, 0);

  const pendingWithdrawals = withdrawals.filter((w) => {
    const s = String(w.status || "").toUpperCase();
    return s === "PENDING" || s === "PROCESSING" || s === "AWAITING_APPROVAL";
  }).length;

  const roiValues = investors
    .map((inv) =>
      Number(
        inv.expectedYield ??
          inv.roi ??
          inv.apy ??
          inv.product?.expectedYield ??
          NaN,
      ),
    )
    .filter((n) => Number.isFinite(n) && n > 0);

  const avgRoi =
    roiValues.length > 0
      ? `${(roiValues.reduce((a, b) => a + b, 0) / roiValues.length).toFixed(1)}%`
      : "—";

  const kpis = [
    {
      label: "Institutional Investors",
      value: totalInvestors.toLocaleString(),
      sub: `${investors.length} position records`,
      icon: <Users size={18} color="#059669" />,
    },
    {
      label: "Allocated Principal",
      value: formatCompactAmount(totalInvested, currency),
      sub: "Across structured tranches",
      icon: <Wallet size={18} color="#059669" />,
    },
    {
      label: "Pending Withdrawals",
      value: pendingWithdrawals.toLocaleString(),
      sub: "Awaiting review / settlement",
      icon: <Clock size={18} color="#d97706" />,
    },
    {
      label: "Avg Target Yield",
      value: avgRoi,
      sub: "Weighted / reported APY",
      icon: <TrendingUp size={18} color="#059669" />,
    },
  ];

  return (
    <div className={styles.kpiGrid}>
      {kpis.map((kpi, i) => (
        <div key={i} className={styles.card}>
          <div className={styles.kpiTopRow}>
            <span className={styles.label}>{kpi.label}</span>
            <div className={styles.iconBox}>{kpi.icon}</div>
          </div>
          <h3 className={styles.value}>{kpi.value}</h3>
          <span className={styles.sub}>{kpi.sub}</span>
        </div>
      ))}
    </div>
  );
}
