"use client";

import React from "react";
import styles from "./styles/AssetCard.module.css";
import { formatCurrency } from "@/app/integrations/utils/currency";
import type {
  InvestmentProductDraft,
  PartnerAssetRecord,
  ReviewGateStatus,
} from "@/app/integrations/types/asset-product";
import { ShieldCheck, Scale, PlusCircle, MapPin } from "lucide-react";

interface AssetCardProps {
  asset: PartnerAssetRecord;
  currency?: string;
  productsCount: number;
  latestProduct?: InvestmentProductDraft;
  onStructureProduct: (asset: PartnerAssetRecord) => void;
}

const APPROVED_STAGES = new Set(["approved", "funding", "completed"]);

function getGatePillStyle(status?: string): React.CSSProperties {
  const base: React.CSSProperties = {
    display: "inline-flex",
    alignItems: "center",
    gap: "4px",
    padding: "3px 8px",
    borderRadius: "999px",
    fontSize: "11px",
    fontWeight: 700,
    letterSpacing: "0.02em",
    textTransform: "uppercase",
  };

  if (status === "APPROVED") {
    return {
      ...base,
      backgroundColor: "#ecfdf5",
      color: "#047857",
      border: "1px solid #a7f3d0",
    };
  }
  if (status === "REJECTED") {
    return {
      ...base,
      backgroundColor: "#fef2f2",
      color: "#b91c1c",
      border: "1px solid #fecaca",
    };
  }
  return {
    ...base,
    backgroundColor: "#fffbeb",
    color: "#b45309",
    border: "1px solid #fde68a",
  };
}

function getStageBadgeStyle(stageKey: string): React.CSSProperties {
  if (stageKey === "funding" || stageKey === "approved") {
    return {
      backgroundColor: "#ecfdf5",
      color: "#047857",
      border: "1px solid #a7f3d0",
    };
  }
  if (stageKey === "completed") {
    return {
      backgroundColor: "#eff6ff",
      color: "#1d4ed8",
      border: "1px solid #bfdbfe",
    };
  }
  if (stageKey === "rejected") {
    return {
      backgroundColor: "#fef2f2",
      color: "#b91c1c",
      border: "1px solid #fecaca",
    };
  }
  return {
    backgroundColor: "#f8fafc",
    color: "#475569",
    border: "1px solid #cbd5e1",
  };
}

export default function AssetCard({
  asset,
  currency = "SAR",
  productsCount,
  latestProduct,
  onStructureProduct,
}: AssetCardProps) {
  const safeTarget = Number.isFinite(Number(asset.target))
    ? Math.max(0, Number(asset.target))
    : 0;
  const safeRaised = Number.isFinite(Number(asset.raised))
    ? Math.max(0, Number(asset.raised))
    : 0;
  const progressValue =
    safeTarget > 0 ? Math.min((safeRaised / safeTarget) * 100, 100) : 0;
  const progressLabel = progressValue.toFixed(1);

  const stageKey = String(asset.stage || "DRAFT").toLowerCase();
  const canStructureProduct = APPROVED_STAGES.has(stageKey);

  const legalStatus: ReviewGateStatus =
    (latestProduct?.legalReviewStatus as ReviewGateStatus) ||
    (asset.legalReviewStatus as ReviewGateStatus) ||
    "PENDING_REVIEW";
  const shariahStatus: ReviewGateStatus =
    (latestProduct?.shariahReviewStatus as ReviewGateStatus) ||
    (asset.shariahReviewStatus as ReviewGateStatus) ||
    "PENDING_REVIEW";

  const safeRoi = Number.isFinite(Number(asset.roi)) ? Number(asset.roi) : 0;
  const safeInvestors = Number.isFinite(Number(asset.investors))
    ? Number(asset.investors)
    : 0;

  return (
    <div
      className={styles.card}
      style={{
        borderRadius: "12px",
        border: "1px solid #e2e8f0",
        backgroundColor: "#ffffff",
      }}
    >
      {/* Header: Asset Name + Stage */}
      <div
        className={styles.header}
        style={{
          alignItems: "flex-start",
          gap: "12px",
          marginBottom: "12px",
        }}
      >
        <div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              flexWrap: "wrap",
              marginBottom: "4px",
            }}
          >
            <span
              className={styles.type}
              style={{
                margin: 0,
                fontSize: "11px",
                fontWeight: 700,
                letterSpacing: "0.04em",
                textTransform: "uppercase",
                color: "#64748b",
              }}
            >
              {asset.type || "REAL ESTATE ASSET"}
            </span>
            {asset.location && (
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "3px",
                  fontSize: "11px",
                  fontWeight: 500,
                  color: "#64748b",
                }}
              >
                <MapPin size={11} />
                {asset.location}
              </span>
            )}
          </div>
          <h3
            className={styles.name}
            style={{
              margin: 0,
              fontSize: "17px",
              fontWeight: 700,
              color: "#0f172a",
            }}
          >
            {asset.name}
          </h3>
        </div>

        <span
          className={`${styles.stage} ${styles[stageKey] || ""}`}
          style={{
            ...getStageBadgeStyle(stageKey),
            borderRadius: "999px",
            fontSize: "11px",
            fontWeight: 700,
            textTransform: "uppercase",
            padding: "4px 10px",
          }}
        >
          {asset.stage}
        </span>
      </div>

      {/* Dual-Gate Review Status Pills */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "6px",
          marginBottom: "14px",
        }}
      >
        <span style={getGatePillStyle(legalStatus)}>
          <Scale size={12} />
          Legal: {legalStatus.replaceAll("_", " ")}
        </span>

        <span style={getGatePillStyle(shariahStatus)}>
          <ShieldCheck size={12} />
          Shariah: {shariahStatus.replaceAll("_", " ")}
        </span>
      </div>

      {/* Progress */}
      <div
        className={styles.progressWrapper}
        style={{
          padding: "10px 12px",
          borderRadius: "10px",
          backgroundColor: "#f8fafc",
          border: "1px solid #e2e8f0",
          marginBottom: "12px",
        }}
      >
        <div className={styles.progressHeader}>
          <span
            className={styles.progressLabel}
            style={{ fontSize: "12px", fontWeight: 600, color: "#475569" }}
          >
            Offering Funding Progress
          </span>
          <span
            className={styles.percent}
            style={{
              fontSize: "12px",
              fontWeight: 700,
              color: "#0f172a",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {progressLabel}%
          </span>
        </div>
        <div
          className={styles.progressBar}
          style={{
            height: "7px",
            borderRadius: "999px",
            backgroundColor: "#e2e8f0",
            overflow: "hidden",
            marginTop: "6px",
          }}
        >
          <div
            className={styles.progress}
            style={{
              width: `${progressValue}%`,
              height: "100%",
              backgroundColor: "#059669",
              transition: "width 240ms ease",
            }}
          />
        </div>
      </div>

      {/* Stats Grid */}
      <div className={styles.stats} style={{ gap: "8px" }}>
        <div
          className={styles.statBox}
          style={{
            backgroundColor: "#f8fafc",
            border: "1px solid #e2e8f0",
            borderRadius: "8px",
            padding: "10px 12px",
          }}
        >
          <span className={styles.statLabel}>Target Capital</span>
          <span
            className={styles.statVal}
            style={{ fontVariantNumeric: "tabular-nums", color: "#0f172a" }}
          >
            {formatCurrency(safeTarget, currency)}
          </span>
        </div>

        <div
          className={styles.statBox}
          style={{
            backgroundColor: "#f8fafc",
            border: "1px solid #e2e8f0",
            borderRadius: "8px",
            padding: "10px 12px",
          }}
        >
          <span className={styles.statLabel}>Raised Capital</span>
          <span
            className={styles.statVal}
            style={{
              fontVariantNumeric: "tabular-nums",
              color: "#047857",
              fontWeight: 700,
            }}
          >
            {formatCurrency(safeRaised, currency)}
          </span>
        </div>

        <div
          className={styles.statBox}
          style={{
            backgroundColor: "#f8fafc",
            border: "1px solid #e2e8f0",
            borderRadius: "8px",
            padding: "10px 12px",
          }}
        >
          <span className={styles.statLabel}>Indicative Yield</span>
          <span
            className={styles.statVal}
            style={{ fontVariantNumeric: "tabular-nums", color: "#0f172a" }}
          >
            {safeRoi > 0 ? `${safeRoi}% APY` : "—"}
          </span>
        </div>

        <div
          className={styles.statBox}
          style={{
            backgroundColor: "#f8fafc",
            border: "1px solid #e2e8f0",
            borderRadius: "8px",
            padding: "10px 12px",
          }}
        >
          <span className={styles.statLabel}>Structured Tranches</span>
          <span
            className={styles.statVal}
            style={{ fontVariantNumeric: "tabular-nums", color: "#0f172a" }}
          >
            {productsCount} &middot; {safeInvestors} Investors
          </span>
        </div>
      </div>

      {/* Product Action Footer */}
      <div
        style={{
          marginTop: "14px",
          paddingTop: "12px",
          borderTop: "1px solid #e2e8f0",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "10px",
          flexWrap: "wrap",
        }}
      >
        <span style={{ fontSize: "12px", color: "#64748b" }}>
          {latestProduct
            ? `Latest: ${latestProduct.productName} (${latestProduct.offeringStatus.replaceAll("_", " ")})`
            : canStructureProduct
              ? "Approved asset — ready to structure tranche"
              : "Awaiting due-diligence approval before structuring"}
        </span>

        <button
          type="button"
          disabled={!canStructureProduct}
          onClick={() => onStructureProduct(asset)}
          title={
            canStructureProduct
              ? "Structure an investment product on this approved asset"
              : "Asset must pass due diligence before structuring a product"
          }
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            padding: "7px 12px",
            borderRadius: "8px",
            border: canStructureProduct
              ? "1px solid #063b27"
              : "1px solid #cbd5e1",
            backgroundColor: canStructureProduct ? "#063b27" : "#f1f5f9",
            color: canStructureProduct ? "#ffffff" : "#94a3b8",
            fontSize: "12px",
            fontWeight: 600,
            cursor: canStructureProduct ? "pointer" : "not-allowed",
            whiteSpace: "nowrap",
          }}
        >
          <PlusCircle size={14} />
          Structure Product
        </button>
      </div>
    </div>
  );
}
