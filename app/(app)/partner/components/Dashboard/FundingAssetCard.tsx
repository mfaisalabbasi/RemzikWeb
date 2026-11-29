"use client";

import styles from "../Dashboard/styles/FundingAssetCard.module.css";
import { formatCurrency } from "@/app/integrations/utils/currency";

interface Props {
  name: string;
  trancheName?: string | null;
  productId?: string | null;
  target: number;
  raised: number;
  pendingAmount?: number;
  stage: string;
  currency?: string;
}

export default function FundingAssetCard({
  name,
  trancheName,
  productId,
  target,
  raised,
  pendingAmount = 0,
  stage,
  currency = "SAR",
}: Props) {
  const safeTarget = Number(target) || 0;
  const safeRaised = Number(raised) || 0;
  const safePending = Number(pendingAmount) || 0;
  const percent =
    safeTarget > 0
      ? Math.min((safeRaised / safeTarget) * 100, 100).toFixed(0)
      : "0";

  const resolvedTranche =
    trancheName && trancheName.trim()
      ? trancheName.trim()
      : productId
        ? `Tranche (${String(productId).slice(0, 8)}…)`
        : null;

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <div>
          <h4 className={styles.name}>{name}</h4>
          {resolvedTranche ? (
            <div style={{ fontSize: 11, color: "#059669", fontWeight: 600 }}>
              {resolvedTranche}
            </div>
          ) : null}
        </div>
        <span className={styles.stage}>{stage}</span>
      </div>

      <div className={styles.amountWrapper}>
        <p className={styles.amount}>
          {formatCurrency(safeRaised, currency)} /{" "}
          {formatCurrency(safeTarget, currency)}
        </p>
        <p className={styles.percent}>{percent}% Confirmed</p>
      </div>

      {safePending > 0 ? (
        <div style={{ fontSize: 11, color: "#d97706", marginBottom: 6 }}>
          Pending Settlement: {formatCurrency(safePending, currency)}
        </div>
      ) : null}

      <div className={styles.progressBar}>
        <div className={styles.progress} style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
