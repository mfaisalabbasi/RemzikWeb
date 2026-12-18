"use client";

import { useState, useEffect } from "react";
import styles from "./styles/DistributionCard.module.css";
import { Timer, Unlock, DollarSign, Lock } from "lucide-react";
import { formatCurrency } from "@/app/integrations/utils/currency";

interface Props {
  id: string;
  asset: string;
  productId?: string | null;
  productName?: string | null;
  trancheName?: string | null;
  currency?: string;
  stage: string;
  totalRaised: number;
  investors: number;
  nextPayout: string;
  releaseAt?: string;
  canDistribute: boolean;
  onDistribute: (
    assetId: string,
    assetName: string,
    productId?: string | null,
    trancheName?: string | null,
    currency?: string,
  ) => void;
}

function normalizeTrancheName(
  baseTitle: string,
  rawTranche?: string | null,
): string | null {
  if (!rawTranche) return null;
  const trimmed = rawTranche.trim();
  if (!trimmed) return null;

  for (const sep of [" — ", " – ", " - "]) {
    const prefix = `${baseTitle}${sep}`;
    if (trimmed.toLowerCase().startsWith(prefix.toLowerCase())) {
      return trimmed.slice(prefix.length).trim() || trimmed;
    }
  }
  return trimmed;
}

export default function DistributionCard({
  id,
  asset,
  productId,
  productName,
  trancheName,
  currency = "SAR",
  stage,
  totalRaised,
  investors,
  nextPayout,
  releaseAt,
  canDistribute,
  onDistribute,
}: Props) {
  const [timeLeft, setTimeLeft] = useState("");
  const [isCapitalReleased, setIsCapitalReleased] = useState(false);

  const cleanTrancheName = normalizeTrancheName(
    asset,
    trancheName || productName,
  );
  const safeRaised = Number(totalRaised) || 0;
  const safeInvestors = Number(investors) || 0;

  useEffect(() => {
    if (!releaseAt) return;

    const target = new Date(releaseAt).getTime();
    if (!Number.isFinite(target)) return;

    const tick = (): boolean => {
      const diff = target - Date.now();
      if (diff <= 0) {
        setIsCapitalReleased(true);
        setTimeLeft("Ready");
        return true;
      }
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor(
        (diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60),
      );
      setIsCapitalReleased(false);
      setTimeLeft(`${days}d ${hours}h`);
      return false;
    };

    if (tick()) return;

    const timer = setInterval(() => {
      if (tick()) {
        clearInterval(timer);
      }
    }, 60000);

    return () => clearInterval(timer);
  }, [releaseAt]);

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <div>
          <h3 className={styles.name}>{asset}</h3>
          {cleanTrancheName && (
            <span
              style={{
                display: "inline-block",
                marginTop: "4px",
                fontSize: "0.75rem",
                fontWeight: 700,
                color: "#059669",
              }}
            >
              Tranche: {cleanTrancheName}
            </span>
          )}
        </div>
        <span
          className={`${styles.stage} ${styles[(stage || "").toLowerCase()] || styles.funding}`}
        >
          {stage}
        </span>
      </div>

      <div className={styles.stats}>
        <div className={styles.statBox}>
          <span className={styles.label}>Confirmed Raised</span>
          <span className={styles.val}>
            {formatCurrency(safeRaised, currency)}
          </span>
        </div>
        <div className={styles.statBox}>
          <span className={styles.label}>Participants</span>
          <span className={styles.val}>{safeInvestors} Investors</span>
        </div>
        <div className={styles.statBox}>
          <span className={styles.label}>
            {isCapitalReleased ? "Capital Status" : "Release Window"}
          </span>
          <span
            className={styles.val}
            style={{ display: "flex", alignItems: "center", gap: "4px" }}
          >
            {isCapitalReleased ? (
              <Unlock size={13} color="#059669" />
            ) : (
              <Timer size={13} color="#d97706" />
            )}
            {timeLeft || nextPayout}
          </span>
        </div>
      </div>

      <button
        type="button"
        disabled={!canDistribute}
        onClick={() =>
          onDistribute(id, asset, productId ?? null, cleanTrancheName, currency)
        }
        className={styles.distributeBtn}
        style={
          !canDistribute ? { opacity: 0.55, cursor: "not-allowed" } : undefined
        }
        title={
          canDistribute
            ? "Report income & trigger distribution"
            : "Requires ORG_ADMIN or FINANCE role"
        }
      >
        {canDistribute ? <DollarSign size={15} /> : <Lock size={14} />}
        {canDistribute ? "Distribute Yield" : "Finance / Admin Only"}
      </button>
    </div>
  );
}
