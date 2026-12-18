"use client";

import { useMemo } from "react";
import styles from "./assets.module.css";

interface ProductTrancheSummary {
  id: string;
  productName?: string;
  expectedYield?: number | string | null;
  targetRaise?: number | string | null;
  funded?: number | string | null;
}

interface AssetSummaryProps {
  asset: any;
  selectedProductId?: string | null;
}

function toSafeNumber(value: unknown, fallback = 0): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function formatSar(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "SAR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(toSafeNumber(amount, 0));
}

const metaCellStyle: React.CSSProperties = {
  padding: "10px 12px",
  borderRadius: "8px",
  backgroundColor: "#f8fafc",
  border: "1px solid #e2e8f0",
  display: "flex",
  flexDirection: "column",
  gap: "4px",
};

const metaLabelStyle: React.CSSProperties = {
  fontSize: "10px",
  fontWeight: 700,
  letterSpacing: "0.05em",
  textTransform: "uppercase",
  color: "#64748b",
};

const metaValueStyle: React.CSSProperties = {
  fontSize: "13px",
  fontWeight: 600,
  color: "#0f172a",
  fontVariantNumeric: "tabular-nums",
};

export const AssetSummary = ({
  asset,
  selectedProductId,
}: AssetSummaryProps) => {
  const products: ProductTrancheSummary[] = useMemo(
    () => (Array.isArray(asset?.products) ? asset.products : []),
    [asset?.products],
  );

  const selectedProduct = useMemo(() => {
    if (!products.length || !selectedProductId) return null;
    return products.find((p) => p.id === selectedProductId) || null;
  }, [products, selectedProductId]);

  const {
    originatorName,
    submissionDate,
    displayYield,
    fundedAmount,
    targetAmount,
    fundingPercent,
    capitalScopeLabel,
  } = useMemo(() => {
    if (!asset) {
      return {
        originatorName: "Originator Entity",
        submissionDate: "—",
        displayYield: 0,
        fundedAmount: 0,
        targetAmount: 0,
        fundingPercent: 0,
        capitalScopeLabel: "Capital Raised",
      };
    }

    const orgOrPartnerName =
      asset.organization?.legalName ||
      asset.partner?.companyName ||
      asset.partner?.user?.name ||
      "Originator Entity";

    const parsedDate = asset.createdAt ? new Date(asset.createdAt) : null;
    const formattedDate =
      parsedDate && !Number.isNaN(parsedDate.getTime())
        ? parsedDate.toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          })
        : "—";

    const assetTotal = Math.max(
      0,
      toSafeNumber(asset.totalValue ?? asset.funding?.target, 0),
    );
    const assetFunded = Math.max(
      0,
      toSafeNumber(asset.funded ?? asset.funding?.raised, 0),
    );

    const trancheYields = products
      .map((p) => Number(p.expectedYield))
      .filter((y) => Number.isFinite(y) && y > 0);

    const avgTrancheYield =
      trancheYields.length > 0
        ? trancheYields.reduce((sum, y) => sum + y, 0) / trancheYields.length
        : 0;

    let resolvedYield = toSafeNumber(asset.expectedYield, 0);
    if (selectedProduct) {
      const prodYield = Number(selectedProduct.expectedYield);
      resolvedYield =
        Number.isFinite(prodYield) && prodYield > 0
          ? prodYield
          : avgTrancheYield || resolvedYield;
    } else if (resolvedYield <= 0 && avgTrancheYield > 0) {
      resolvedYield = avgTrancheYield;
    }

    let resolvedFunded = assetFunded;
    let resolvedTarget = assetTotal;
    let scopeLabel = "Capital Raised";

    if (selectedProduct) {
      resolvedTarget = Math.max(
        0,
        toSafeNumber(selectedProduct.targetRaise, assetTotal),
      );
      resolvedFunded = Math.max(
        0,
        toSafeNumber(
          selectedProduct.funded,
          products.length === 1 ? assetFunded : 0,
        ),
      );
      scopeLabel = selectedProduct.productName
        ? `Capital Raised · ${selectedProduct.productName}`
        : "Tranche Capital Raised";
    } else if (products.length > 0) {
      const sumTarget = products.reduce(
        (sum, p) => sum + toSafeNumber(p.targetRaise, 0),
        0,
      );
      const sumFunded = products.reduce(
        (sum, p) => sum + toSafeNumber(p.funded, 0),
        0,
      );
      if (sumTarget > 0) resolvedTarget = sumTarget;
      if (sumFunded > 0) resolvedFunded = sumFunded;
      scopeLabel = "Combined Tranche Capital";
    }

    const ratio =
      resolvedTarget > 0 ? (resolvedFunded / resolvedTarget) * 100 : 0;
    const clampedPercent = Math.min(Math.max(ratio, 0), 100);

    return {
      originatorName: orgOrPartnerName,
      submissionDate: formattedDate,
      displayYield: Number(resolvedYield.toFixed(2)),
      fundedAmount: resolvedFunded,
      targetAmount: resolvedTarget,
      fundingPercent: clampedPercent,
      capitalScopeLabel: scopeLabel,
    };
  }, [asset, products, selectedProduct]);

  if (!asset) {
    return (
      <div
        className={styles.card}
        style={{
          borderRadius: "12px",
          border: "1px solid #e2e8f0",
          backgroundColor: "#ffffff",
        }}
      >
        Loading Origination Context...
      </div>
    );
  }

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
        className={styles.cardHeader}
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "8px",
          marginBottom: "14px",
        }}
      >
        <h3 className={styles.cardTitle} style={{ margin: 0 }}>
          Asset Origination Context
        </h3>
        <span
          className={styles.badge}
          style={{
            fontSize: "11px",
            fontWeight: 700,
            letterSpacing: "0.03em",
            textTransform: "uppercase",
            padding: "4px 10px",
            borderRadius: "999px",
            backgroundColor: "#f1f5f9",
            color: "#334155",
            border: "1px solid #e2e8f0",
          }}
        >
          {asset.type || "RWA"}
        </span>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "10px",
          marginBottom: "14px",
        }}
      >
        <div style={metaCellStyle}>
          <span style={metaLabelStyle}>Originator</span>
          <span style={metaValueStyle}>{originatorName}</span>
        </div>

        <div style={metaCellStyle}>
          <span style={metaLabelStyle}>Submission Date</span>
          <span style={metaValueStyle}>{submissionDate}</span>
        </div>

        <div style={metaCellStyle}>
          <span style={metaLabelStyle}>Expected Yield</span>
          <span
            style={{
              ...metaValueStyle,
              color: displayYield > 0 ? "#047857" : "#475569",
              fontWeight: 700,
            }}
          >
            {displayYield > 0 ? `${displayYield}% APY` : "Pending Structure"}
          </span>
        </div>

        <div style={metaCellStyle}>
          <span style={metaLabelStyle}>Asset Status</span>
          <span
            className={styles.statusText}
            data-status={asset.status}
            style={{
              ...metaValueStyle,
              fontSize: "12px",
            }}
          >
            {asset.status || "SUBMITTED"}
          </span>
        </div>
      </div>

      <div
        style={{
          padding: "12px 14px",
          borderRadius: "10px",
          backgroundColor: "#f8fafc",
          border: "1px solid #e2e8f0",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "8px",
            fontSize: "12px",
          }}
        >
          <span style={{ color: "#475569", fontWeight: 500 }}>
            {capitalScopeLabel}
          </span>
          <strong
            style={{
              color: "#0f172a",
              fontWeight: 700,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {fundingPercent.toFixed(1)}%
          </strong>
        </div>

        <div
          style={{
            height: "7px",
            borderRadius: "999px",
            backgroundColor: "#e2e8f0",
            overflow: "hidden",
            marginTop: "8px",
          }}
        >
          <div
            style={{
              width: `${fundingPercent}%`,
              height: "100%",
              backgroundColor: "#059669",
              transition: "width 240ms ease",
            }}
          />
        </div>

        <div
          style={{
            marginTop: "8px",
            fontSize: "12px",
            color: "#64748b",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          <strong style={{ color: "#0f172a" }}>
            {formatSar(fundedAmount)}
          </strong>{" "}
          / {formatSar(targetAmount)}
        </div>
      </div>
    </div>
  );
};
