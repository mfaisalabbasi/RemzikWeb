"use client";

import styles from "./styles/ProfileStats.module.css";
import { Layers, Users, Wallet, GitBranch, Clock } from "lucide-react";
import { formatCurrency } from "@/app/integrations/utils/currency";

interface StatsProps {
  stats: {
    totalAssets?: number;
    totalTranches?: number;
    totalInvestors?: number;
    totalFunding?: number;
    confirmedRaised?: number;
    pendingAmount?: number;
  };
  currency?: string;
}

export default function ProfileStats({ stats, currency = "SAR" }: StatsProps) {
  const totalAssets = Math.max(0, Number(stats?.totalAssets) || 0);
  const totalTranches = Math.max(0, Number(stats?.totalTranches) || 0);
  const totalInvestors = Math.max(0, Number(stats?.totalInvestors) || 0);
  const confirmedFunding = Math.max(
    0,
    Number(stats?.confirmedRaised ?? stats?.totalFunding) || 0,
  );
  const pendingAmount = Math.max(0, Number(stats?.pendingAmount) || 0);

  return (
    <div className={styles.statsGrid}>
      <div className={styles.statCard}>
        <div className={styles.statTopRow}>
          <span className={styles.label}>Total Assets</span>
          <div className={styles.iconBox}>
            <Layers size={16} color="#059669" />
          </div>
        </div>
        <span className={styles.value}>{totalAssets}</span>
      </div>

      <div className={styles.statCard}>
        <div className={styles.statTopRow}>
          <span className={styles.label}>Active Tranches</span>
          <div className={styles.iconBox}>
            <GitBranch size={16} color="#059669" />
          </div>
        </div>
        <span className={styles.value}>{totalTranches}</span>
      </div>

      <div className={styles.statCard}>
        <div className={styles.statTopRow}>
          <span className={styles.label}>Confirmed Investors</span>
          <div className={styles.iconBox}>
            <Users size={16} color="#059669" />
          </div>
        </div>
        <span className={styles.value}>{totalInvestors}</span>
      </div>

      <div className={styles.statCard}>
        <div className={styles.statTopRow}>
          <span className={styles.label}>Confirmed Funding</span>
          <div className={styles.iconBox}>
            <Wallet size={16} color="#059669" />
          </div>
        </div>
        <span className={styles.value}>
          {formatCurrency(confirmedFunding, currency)}
        </span>
      </div>

      {pendingAmount > 0 && (
        <div className={styles.statCard}>
          <div className={styles.statTopRow}>
            <span className={styles.label}>Pending Settlement</span>
            <div className={styles.iconBox}>
              <Clock size={16} color="#d97706" />
            </div>
          </div>
          <span className={styles.value}>
            {formatCurrency(pendingAmount, currency)}
          </span>
        </div>
      )}
    </div>
  );
}
