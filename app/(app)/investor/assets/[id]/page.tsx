"use client";

import { useParams, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import styles from "../../components/assets/detail/Details.module.css";

import AssetHero from "../../components/assets/detail/AssetHero";
import AssetStatsBar from "../../components/assets/detail/AssetStats";
import AssetTabs from "../../components/assets/detail/AssetTabs";
import InvestmentPanel from "../../components/assets/detail/InvestmentPanel";
import TrustSignals from "../../components/assets/detail/TrustSignals";
import Loading from "../../components/assets/detail/loading";
import OnChainTelemetryBar from "../../components/assets/detail/OnChainTelemetryBar";

type RiskLevel = "Low" | "Moderate" | "High";

interface ApiProductTranche {
  id: string;
  productName?: string;
  offeringStructure?: string;
  minimumInvestment?: number | string;
  targetRaise?: number | string;
  durationMonths?: number;
  expectedYield?: number | string;
  eligibilityTier?: string;
  legalReviewStatus?: string;
  shariahReviewStatus?: string;
  offeringStatus?: string;
  tokenSupply?: number | string | null;
  unitPrice?: number | string | null;
  tokenAddress?: string | null;
  governanceAddress?: string | null;
  treasuryAddress?: string | null;
  symbol?: string | null;
  funded?: number | string;
  investors?: number;
}

interface ApiAsset {
  id: string;
  title: string;
  description: string;
  expectedYield: number;
  totalValue: number;
  tokenSupply?: number;
  galleryImages: string[];
  type: string;
  location?: string;
  tenure?: number;
  risk?: RiskLevel;
  overview?: string;
  financials?: string;
  shariah?: string;
  documents?: any[];
  funded?: number;
  investors?: number;
  tokenAddress?: string | null;
  governanceAddress?: string | null;
  treasuryAddress?: string | null;
  symbol?: string | null;
  products?: ApiProductTranche[];
}

export default function AssetDetailPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const assetId = params?.id as string;
  const queryProductId = searchParams?.get("productId") || "";

  const [asset, setAsset] = useState<ApiAsset | null>(null);
  const [selectedProductId, setSelectedProductId] = useState<string>("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!assetId) return;

    fetch(`${process.env.NEXT_PUBLIC_API_URL}/assets/${assetId}`, {
      credentials: "include",
    })
      .then((res) => {
        if (!res.ok) throw new Error("Failed to fetch asset");
        return res.json();
      })
      .then((data: ApiAsset) => {
        setAsset(data);
        const list = Array.isArray(data?.products) ? data.products : [];
        const fromQuery = queryProductId
          ? list.find((p) => String(p.id) === String(queryProductId))
          : undefined;
        const preferred =
          fromQuery ||
          list.find((p) => p.offeringStatus === "ACTIVE" || !!p.tokenAddress) ||
          list[0];
        setSelectedProductId(preferred?.id || "");
      })
      .catch((err) => {
        console.error("Asset fetch error:", err);
      })
      .finally(() => setLoading(false));
  }, [assetId, queryProductId]);

  const products = useMemo(
    () => (Array.isArray(asset?.products) ? asset.products : []),
    [asset?.products],
  );

  const activeProduct = useMemo(
    () =>
      products.find((p) => p.id === selectedProductId) || products[0] || null,
    [products, selectedProductId],
  );

  if (loading) return <Loading />;

  if (!asset) {
    return <div className={styles.pageContainer}>Asset vault not found.</div>;
  }

  const totalVal =
    Number(activeProduct?.targetRaise) || Number(asset.totalValue) || 0;
  const unitPrice = Number(activeProduct?.unitPrice) || 0;
  const minInvest =
    Number(activeProduct?.minimumInvestment) ||
    (unitPrice > 0
      ? unitPrice
      : totalVal /
        (Number(activeProduct?.tokenSupply || asset.tokenSupply) || 1));

  const tokenAddress =
    activeProduct?.tokenAddress || asset.tokenAddress || undefined;
  const governanceAddress =
    activeProduct?.governanceAddress || asset.governanceAddress || undefined;
  const treasuryAddress =
    activeProduct?.treasuryAddress || asset.treasuryAddress || undefined;
  const symbol = activeProduct?.symbol || asset.symbol || "REMZ";

  const uiData = {
    title: asset.title,
    location: asset.location || "Saudi Arabia",
    image: asset.galleryImages?.[0] || "/slider/real-estate.jpg",
    roi: Number(activeProduct?.expectedYield ?? asset.expectedYield) || 8,
    tenure: Number(activeProduct?.durationMonths ?? asset.tenure) || 12,
    minInvest,
    type: asset.type || "Real Estate",
    risk: asset.risk || "Moderate",
    overview: asset.overview || asset.description || "No overview available",
    financials:
      asset.financials || "Projected returns based on asset performance.",
    shariah:
      asset.shariah ||
      "Structured under Shariah-compliant asset-backed financing.",
    documents: asset.documents || [],
    funded: Number(activeProduct?.funded ?? asset.funded) || 0,
    investors: Number(activeProduct?.investors ?? asset.investors) || 0,
    target: totalVal,
  };

  return (
    <div className={styles.pageContainer}>
      <AssetHero
        title={uiData.title}
        location={uiData.location}
        image={uiData.image}
        type={uiData.type}
      />

      {products.length > 0 && (
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
            padding: "14px 18px",
            marginBottom: "16px",
            borderRadius: "12px",
            background: "#f8fafc",
            border: "1px solid #e2e8f0",
          }}
        >
          <div>
            <div
              style={{ fontSize: "12px", fontWeight: 700, color: "#0f172a" }}
            >
              Structured Investment Tranche
            </div>
            <div style={{ fontSize: "12px", color: "#64748b" }}>
              {activeProduct?.offeringStructure || "Structured Product"} •
              Legal: {activeProduct?.legalReviewStatus || "PENDING_REVIEW"} •
              Shariah: {activeProduct?.shariahReviewStatus || "PENDING_REVIEW"}{" "}
              - Status: {activeProduct?.offeringStatus || "DRAFT"}
            </div>
          </div>

          <select
            value={activeProduct?.id || ""}
            onChange={(e) => setSelectedProductId(e.target.value)}
            style={{
              padding: "8px 12px",
              borderRadius: "8px",
              border: "1px solid #cbd5e1",
              backgroundColor: "#ffffff",
              color: "#0f172a",
              fontSize: "13px",
              fontWeight: 600,
            }}
          >
            {products.map((prod) => (
              <option key={prod.id} value={prod.id}>
                {prod.productName || prod.id} ({prod.offeringStatus || "DRAFT"})
              </option>
            ))}
          </select>
        </div>
      )}

      <OnChainTelemetryBar
        tokenAddress={tokenAddress}
        governanceAddress={governanceAddress}
        treasuryAddress={treasuryAddress}
        symbol={symbol}
      />

      <div className={styles.metrics}>
        <AssetStatsBar
          roi={`${uiData.roi}%`}
          tenure={`${uiData.tenure} Months`}
          minInvest={`SAR ${uiData.minInvest.toLocaleString(undefined, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}`}
          type={uiData.type}
          risk={uiData.risk}
        />

        <TrustSignals
          funded={uiData.funded}
          target={uiData.target}
          investors={uiData.investors}
          risk={uiData.risk}
        />
      </div>

      <div className={styles.mainGrid}>
        <div className={styles.left}>
          <AssetTabs
            asset={
              activeProduct
                ? {
                    ...asset,
                    tokenAddress,
                    governanceAddress,
                    treasuryAddress,
                    symbol,
                    activeProduct,
                    selectedProductId: activeProduct.id,
                  }
                : asset
            }
            overview={uiData.overview}
            financials={uiData.financials}
            shariah={uiData.shariah}
            documents={uiData.documents}
          />
        </div>

        <div className={styles.right}>
          <InvestmentPanel
            assetId={asset.id}
            productId={activeProduct?.id}
            min={uiData.minInvest}
            roi={uiData.roi}
            tenure={uiData.tenure}
            isTokenized={Boolean(tokenAddress)}
            offeringStatus={activeProduct?.offeringStatus}
          />
        </div>
      </div>
    </div>
  );
}
