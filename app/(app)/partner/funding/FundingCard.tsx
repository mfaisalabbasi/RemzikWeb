"use client";

import styles from "./styles/FundingCard.module.css";
import { formatCurrency } from "@/app/integrations/utils/currency";

interface Props {
  asset: string;
  productId?: string | null;
  trancheName?: string | null;
  currency?: string;
  target: number;
  raised: number;
  pendingAmount?: number;
  roi: number;
  investors: number;
  stage: string;
}

export default function FundingCard({
  asset,
  productId,
  trancheName,
  currency = "SAR",
  target,
  raised,
  pendingAmount = 0,
  roi,
  investors,
  stage,
}: Props) {
  const safeTarget =
    Number.isFinite(Number(target)) && Number(target) > 0 ? Number(target) : 0;
  const confirmedRaised = Number.isFinite(Number(raised))
    ? Math.max(0, Number(raised))
    : 0;
  const pending = Number.isFinite(Number(pendingAmount))
    ? Math.max(0, Number(pendingAmount))
    : 0;

  const progressRaw =
    safeTarget > 0 ? Math.min((confirmedRaised / safeTarget) * 100, 100) : 0;
  const progressDisplay = progressRaw.toFixed(1).replace(/\.0$/, "");
  const stageKey = String(stage || "funding").toLowerCase();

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
          <h3 className={styles.asset}>{asset}</h3>
          {resolvedTranche ? (
            <div
              style={{
                fontSize: 12,
                color: "#059669",
                fontWeight: 600,
                marginTop: 2,
              }}
            >
              {resolvedTranche}
            </div>
          ) : null}
        </div>
        <span
          className={`${styles.stage} ${styles[stageKey] || styles.funding}`}
        >
          {stage}
        </span>
      </div>

      <div className={styles.progressWrapper}>
        <div className={styles.progressHeader}>
          <span className={styles.progressLabel}>
            Confirmed Subscription Rate
          </span>
          <span className={styles.percent}>{progressDisplay}% Funded</span>
        </div>
        <div className={styles.progressBar}>
          <div
            className={styles.progress}
            style={{ width: `${progressRaw}%` }}
          />
        </div>
      </div>

      <div className={styles.stats}>
        <div className={styles.statBox}>
          <span className={styles.label}>Target Capital</span>
          <span className={styles.val}>
            {formatCurrency(safeTarget, currency)}
          </span>
        </div>
        <div className={styles.statBox}>
          <span className={styles.label}>Confirmed Raised</span>
          <span className={styles.val} style={{ color: "#059669" }}>
            {formatCurrency(confirmedRaised, currency)}
          </span>
        </div>
        <div className={styles.statBox}>
          <span className={styles.label}>Pending Settlement</span>
          <span className={styles.val} style={{ color: "#d97706" }}>
            {formatCurrency(pending, currency)}
          </span>
        </div>
        <div className={styles.statBox}>
          <span className={styles.label}>Participants</span>
          <span className={styles.val}>{Number(investors || 0)} Investors</span>
        </div>
      </div>

      <div style={{ marginTop: 10, fontSize: 12, color: "#475569" }}>
        Target Yield: <strong>{roi}% APY</strong> • Pending items remain
        unconfirmed until settled
      </div>
    </div>
  );
}
