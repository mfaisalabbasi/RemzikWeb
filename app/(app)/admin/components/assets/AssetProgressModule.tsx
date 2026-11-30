"use client";

import { useMemo } from "react";
import styles from "./assets.module.css";

interface ProductTrancheProgress {
  id: string;
  productName?: string;
  targetRaise?: number;
  funded?: number;
  tokenSupply?: number | null;
  tokenAddress?: string | null;
  offeringStatus?: string;
}

interface AssetProgressProps {
  asset: any;
  selectedProductId?: string | null;
}

function toSafeNumber(value: unknown, fallback = 0): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function formatSarCompact(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "SAR",
    maximumFractionDigits: 0,
  }).format(toSafeNumber(amount, 0));
}

export const AssetProgressModule = ({
  asset,
  selectedProductId,
}: AssetProgressProps) => {
  if (!asset) return null;

  const products: ProductTrancheProgress[] = useMemo(
    () => (Array.isArray(asset?.products) ? asset.products : []),
    [asset?.products],
  );

  const activeTranche = useMemo(() => {
    if (!products.length) return null;
    if (selectedProductId) {
      return products.find((p) => p.id === selectedProductId) || products[0];
    }
    return null;
  }, [products, selectedProductId]);

  const {
    fundedAmount,
    targetAmount,
    progressPercent,
    currentStageIndex,
    tokenizedCount,
    totalTranches,
    scopeLabel,
  } = useMemo(() => {
    const hasTranches = products.length > 0;
    const tokenizedTranches = products.filter((p) => Boolean(p.tokenAddress));

    const assetFunded = Math.max(
      0,
      toSafeNumber(asset.funded ?? asset.funding?.raised, 0),
    );
    const assetTarget = Math.max(
      0,
      toSafeNumber(asset.totalValue ?? asset.funding?.target, 0),
    );

    if (activeTranche) {
      const trancheTarget = Math.max(
        0,
        toSafeNumber(activeTranche.targetRaise, assetTarget),
      );
      const trancheFunded = Math.max(
        0,
        toSafeNumber(
          activeTranche.funded,
          products.length === 1 ? assetFunded : 0,
        ),
      );
      const rawPercent =
        trancheTarget > 0 ? (trancheFunded / trancheTarget) * 100 : 0;

      let stageIndex = 0;
      if (activeTranche.tokenAddress) {
        stageIndex = 2;
      } else if (asset.status === "APPROVED") {
        stageIndex = 1;
      }

      return {
        fundedAmount: trancheFunded,
        targetAmount: trancheTarget,
        progressPercent: Math.min(Math.max(Math.round(rawPercent), 0), 100),
        currentStageIndex: stageIndex,
        tokenizedCount: tokenizedTranches.length,
        totalTranches: products.length,
        scopeLabel: activeTranche.productName || "Selected Tranche",
      };
    }

    const trancheTargetSum = products.reduce(
      (sum, p) => sum + toSafeNumber(p.targetRaise, 0),
      0,
    );
    const trancheFundedSum = products.reduce(
      (sum, p) => sum + toSafeNumber(p.funded, 0),
      0,
    );

    const resolvedFunded =
      trancheFundedSum > 0 ? trancheFundedSum : assetFunded;
    const resolvedTarget =
      hasTranches && trancheTargetSum > 0 ? trancheTargetSum : assetTarget;

    const rawPercent =
      resolvedTarget > 0 ? (resolvedFunded / resolvedTarget) * 100 : 0;

    const hasOnChainToken =
      Boolean(asset.tokenAddress) || tokenizedTranches.length > 0;

    let stageIndex = 0;
    if (hasOnChainToken) {
      stageIndex = 2;
    } else if (asset.status === "APPROVED" || hasTranches) {
      stageIndex = 1;
    }

    return {
      fundedAmount: resolvedFunded,
      targetAmount: resolvedTarget,
      progressPercent: Math.min(Math.max(Math.round(rawPercent), 0), 100),
      currentStageIndex: stageIndex,
      tokenizedCount: tokenizedTranches.length,
      totalTranches: products.length,
      scopeLabel: hasTranches ? "Combined Tranches" : "Funding Progress",
    };
  }, [asset, products, activeTranche]);

  const stages = ["Originated", "Compliance", "Tokenized"];

  return (
    <div
      className={styles.card}
      style={{
        borderRadius: "12px",
        border: "1px solid #e2e8f0",
        backgroundColor: "#ffffff",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "8px",
          marginBottom: "14px",
        }}
      >
        <h3 className={styles.cardTitle} style={{ margin: 0 }}>
          Capital &amp; Tokenization Progress
        </h3>
        {totalTranches > 0 && (
          <span
            style={{
              fontSize: "11px",
              fontWeight: 600,
              color: "#047857",
              backgroundColor: "#ecfdf5",
              border: "1px solid #a7f3d0",
              padding: "3px 8px",
              borderRadius: "999px",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {tokenizedCount}/{totalTranches} Tokenized
          </span>
        )}
      </div>

      <div
        className={styles.progressSection}
        style={{
          padding: "12px 14px",
          borderRadius: "10px",
          backgroundColor: "#f8fafc",
          border: "1px solid #e2e8f0",
        }}
      >
        <div className={styles.progressLabelRow}>
          <span className={styles.progressLabel} style={{ color: "#475569" }}>
            {scopeLabel}
          </span>
          <span
            className={styles.progressValue}
            style={{
              color: "#0f172a",
              fontWeight: 700,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {progressPercent}%
          </span>
        </div>

        <div
          className={styles.progressTrack}
          style={{
            height: "7px",
            borderRadius: "999px",
            backgroundColor: "#e2e8f0",
            overflow: "hidden",
            marginTop: "8px",
          }}
        >
          <div
            className={styles.progressBarFill}
            style={{
              width: `${progressPercent}%`,
              height: "100%",
              backgroundColor: "#059669",
              transition: "width 240ms ease",
            }}
          />
        </div>

        <div
          className={styles.progressSubtext}
          style={{
            marginTop: "8px",
            fontSize: "12px",
            color: "#64748b",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {formatSarCompact(fundedAmount)} / {formatSarCompact(targetAmount)}{" "}
          raised
        </div>
      </div>

      <div
        className={styles.lifecycleContainer}
        style={{ marginTop: "16px", paddingTop: "4px" }}
      >
        {stages.map((stage, i) => {
          const isCompleted = i < currentStageIndex;
          const isCurrent = i === currentStageIndex;

          return (
            <div key={stage} className={styles.stepItem}>
              <div
                className={`${styles.stepIndicator} ${
                  isCompleted || isCurrent ? styles.stepActive : ""
                }`}
              />
              <div
                className={`${styles.stepLabel} ${
                  isCurrent ? styles.stepLabelCurrent : ""
                } ${isCompleted ? styles.stepLabelActive : ""}`}
              >
                {stage}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
