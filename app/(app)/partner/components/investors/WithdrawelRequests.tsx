"use client";

import styles from "./styles/WithdrawalRequests.module.css";

interface WithdrawalItem {
  id: string;
  investorName?: string;
  asset: string;
  productId?: string | null;
  trancheName?: string | null;
  currency?: string;
  amount: number;
  status: string;
}

interface WithdrawalsProps {
  withdrawals: WithdrawalItem[];
  defaultCurrency?: string;
}

export default function Withdrawals({
  withdrawals = [],
  defaultCurrency = "SAR",
}: WithdrawalsProps) {
  const pendingCount = withdrawals.filter((w) => {
    const s = String(w.status || "").toUpperCase();
    return s === "PENDING" || s === "PROCESSING" || s === "AWAITING_APPROVAL";
  }).length;

  return (
    <div className={styles.wrapper}>
      <div className={styles.headerRow}>
        <h3 className={styles.title}>Withdrawal Requests</h3>
        <span className={styles.badgeCount}>{pendingCount} Pending</span>
      </div>

      <div className={styles.list}>
        {withdrawals.length > 0 ? (
          withdrawals.map((w) => {
            const statusKey = String(w.status || "pending").toLowerCase();
            const curr = w.currency || defaultCurrency;
            return (
              <div key={w.id} className={styles.card}>
                <div className={styles.cardInfo}>
                  <span className={styles.asset}>{w.asset}</span>
                  {(w.trancheName || w.investorName) && (
                    <span style={{ fontSize: 11, color: "#64748b" }}>
                      {[w.investorName, w.trancheName]
                        .filter(Boolean)
                        .join(" • ")}
                    </span>
                  )}
                  <span className={styles.amount}>
                    {curr} {Number(w.amount || 0).toLocaleString()}
                  </span>
                </div>
                <span
                  className={`${styles.status} ${
                    styles[statusKey] || styles.pending
                  }`}
                >
                  {w.status}
                </span>
              </div>
            );
          })
        ) : (
          <div className={styles.emptyBox}>
            No withdrawal requests for the selected filter.
          </div>
        )}
      </div>
    </div>
  );
}
