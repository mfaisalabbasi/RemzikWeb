"use client";

import styles from "./styles/AssetCard.module.css";
import { formatCurrency } from "@/app/integrations/utils/currency";
import type {
  InvestmentProductDraft,
  PartnerAssetRecord,
} from "@/app/integrations/types/asset-product";
import { ShieldCheck, Layers, PlusCircle } from "lucide-react";

interface AssetCardProps {
  asset: PartnerAssetRecord;
  currency?: string;
  productsCount: number;
  latestProduct?: InvestmentProductDraft;
  onStructureProduct: (asset: PartnerAssetRecord) => void;
}

const APPROVED_STAGES = new Set(["approved", "funding", "completed"]);

export default function AssetCard({
  asset,
  currency = "SAR",
  productsCount,
  latestProduct,
  onStructureProduct,
}: AssetCardProps) {
  const safeTarget = Number(asset.target) || 0;
  const safeRaised = Number(asset.raised) || 0;
  const progressValue =
    safeTarget > 0 ? Math.min((safeRaised / safeTarget) * 100, 100) : 0;
  const progressLabel = progressValue.toFixed(0);

  const stageKey = String(asset.stage || "DRAFT").toLowerCase();
  const canStructureProduct = APPROVED_STAGES.has(stageKey);

  const legalStatus =
    latestProduct?.legalReviewStatus ||
    asset.legalReviewStatus ||
    "PENDING_REVIEW";
  const shariahStatus =
    latestProduct?.shariahReviewStatus ||
    asset.shariahReviewStatus ||
    "PENDING_REVIEW";

  return (
    <div className={styles.card}>
      {/* Header: Asset Name + Stage */}
      <div className={styles.header}>
        <div>
          <span className={styles.type}>
            {asset.type || "REAL ESTATE ASSET"}
            {asset.location ? ` • ${asset.location}` : ""}
          </span>
          <h3 className={styles.name}>{asset.name}</h3>
        </div>
        <span className={`${styles.stage} ${styles[stageKey] || ""}`}>
          {asset.stage}
        </span>
      </div>

      {/* Legal & Islamic Finance Review Gates */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "8px",
          marginBottom: "12px",
          fontSize: "12px",
        }}
      >
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "4px",
            padding: "4px 8px",
            borderRadius: "6px",
            background: "#f8fafc",
            border: "1px solid #e2e8f0",
            color: "#334155",
            fontWeight: 600,
          }}
        >
          <ShieldCheck size={13} />
          Legal: {legalStatus.replaceAll("_", " ")}
        </span>

        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "4px",
            padding: "4px 8px",
            borderRadius: "6px",
            background: "#ecfdf5",
            border: "1px solid #a7f3d0",
            color: "#065f46",
            fontWeight: 600,
          }}
        >
          <Layers size={13} />
          Islamic Finance: {shariahStatus.replaceAll("_", " ")}
        </span>
      </div>

      {/* Progress */}
      <div className={styles.progressWrapper}>
        <div className={styles.progressHeader}>
          <span className={styles.progressLabel}>
            Offering Funding Progress
          </span>
          <span className={styles.percent}>{progressLabel}%</span>
        </div>
        <div className={styles.progressBar}>
          <div
            className={styles.progress}
            style={{ width: `${progressValue}%` }}
          />
        </div>
      </div>

      {/* Stats Grid */}
      <div className={styles.stats}>
        <div className={styles.statBox}>
          <span className={styles.statLabel}>Target Capital</span>
          <span className={styles.statVal}>
            {formatCurrency(safeTarget, currency)}
          </span>
        </div>
        <div className={styles.statBox}>
          <span className={styles.statLabel}>Raised Capital</span>
          <span className={styles.statVal} style={{ color: "#059669" }}>
            {formatCurrency(safeRaised, currency)}
          </span>
        </div>
        <div className={styles.statBox}>
          <span className={styles.statLabel}>Indicative Yield</span>
          <span className={styles.statVal}>{asset.roi ?? 0}% APY</span>
        </div>
        <div className={styles.statBox}>
          <span className={styles.statLabel}>Structured Products</span>
          <span className={styles.statVal}>
            {productsCount} ({asset.investors ?? 0} Investors)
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
          gap: "8px",
        }}
      >
        <span style={{ fontSize: "12px", color: "#64748b" }}>
          {latestProduct
            ? `Product: ${latestProduct.productName} (${latestProduct.offeringStatus.replaceAll("_", " ")})`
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
            border: "1px solid #063b27",
            background: canStructureProduct ? "#063b27" : "#94a3b8",
            borderColor: canStructureProduct ? "#063b27" : "#94a3b8",
            color: "#ffffff",
            fontSize: "12px",
            fontWeight: 600,
            cursor: canStructureProduct ? "pointer" : "not-allowed",
            whiteSpace: "nowrap",
            opacity: canStructureProduct ? 1 : 0.75,
          }}
        >
          <PlusCircle size={14} />
          Structure Product
        </button>
      </div>
    </div>
  );
}
