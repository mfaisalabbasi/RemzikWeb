"use client";

import React from "react";
import { MarketPosition } from "./types";
import styles from "./secondary.module.css";
import { TrendingUp, TrendingDown, Tag, Info } from "lucide-react";

type TranchePositionCardData = MarketPosition & {
  productName?: string | null;
  productId?: string | null;
  product?: {
    id?: string;
    productName?: string | null;
  } | null;
};

interface Props {
  position: TranchePositionCardData;
  onBuy: () => void;
  onSell: () => void;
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

export default function MarketPositionCard({ position, onBuy, onSell }: Props) {
  const isPositive = position.pnl >= 0;
  const rawTranche =
    position.productName || position.product?.productName || null;
  const trancheName = normalizeTrancheName(position.assetTitle, rawTranche);
  const badgeId = (position.productId || position.assetId || position.id)
    .slice(0, 8)
    .toUpperCase();

  return (
    <div className={styles.positionCard}>
      <div className={styles.cardHeader}>
        <div className={styles.imageWrapper}>
          <img
            src={position.image || "/slider/real-estate.jpg"}
            alt={position.assetTitle}
            className={styles.assetThumb}
          />
          <div className={styles.statusBadge}>Verified</div>
        </div>
        <div className={styles.titleInfo}>
          <h4>{position.assetTitle}</h4>
          {trancheName && (
            <div
              style={{
                fontSize: "0.75rem",
                fontWeight: 700,
                color: "#059669",
                marginTop: "2px",
              }}
            >
              Tranche: {trancheName}
            </div>
          )}
          <span className={styles.assetId}>
            <Tag size={12} /> {position.productId ? `TR-${badgeId}` : badgeId}
          </span>
        </div>
      </div>

      <div className={styles.financialStats}>
        <div className={styles.statLine}>
          <span className={styles.statLabel}>Held Units</span>
          <span className={styles.statValue}>
            {position.quantity.toLocaleString()}
          </span>
        </div>
        <div className={styles.statLine}>
          <span className={styles.statLabel}>Entry Basis</span>
          <span className={styles.statValue}>
            {position.avgPrice.toLocaleString()} <small>SAR</small>
          </span>
        </div>
      </div>

      <div
        className={`${styles.pnlBox} ${
          isPositive ? styles.positive : styles.negative
        }`}
      >
        <span className={styles.statLabel} style={{ color: "inherit" }}>
          Est. Performance
        </span>
        <div className={styles.pnlFlex}>
          {isPositive ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
          <span>
            {isPositive ? "+" : "-"} {Math.abs(position.pnl).toLocaleString()}{" "}
            <small>SAR</small>
          </span>
        </div>
      </div>

      <div className={styles.cardActions}>
        <button className={styles.btnSecondary} onClick={onBuy}>
          <Info size={14} style={{ marginRight: 6 }} /> Details
        </button>
        <button className={styles.btnPrimary} onClick={onSell}>
          List Units
        </button>
      </div>
    </div>
  );
}
