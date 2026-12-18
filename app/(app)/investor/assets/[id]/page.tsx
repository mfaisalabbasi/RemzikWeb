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
import { resolveRuntimeConfig } from "../../../../integrations/lib/runtime-config";

const DEFAULT_API_URL = (
  process.env.NEXT_PUBLIC_LOCAL_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:4000/api"
).replace(/\/+$/, "");

async function getApiUrl(): Promise<string> {
  try {
    const cfg = await resolveRuntimeConfig();
    return (cfg.apiUrl || DEFAULT_API_URL).replace(/\/+$/, "");
  } catch {
    return DEFAULT_API_URL;
  }
}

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

const formatSar = (value: number) =>
  `SAR ${value.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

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
    let active = true;

    const loadAsset = async () => {
      try {
        const apiUrl = await getApiUrl();
        const res = await fetch(`${apiUrl}/assets/${assetId}`, {
          credentials: "include",
        });
        if (!res.ok) throw new Error("Failed to fetch asset");
        const data: ApiAsset = await res.json();

        if (!active) return;
        setAsset(data);
        const list = Array.isArray(data?.products) ? data.products : [];
        const fromQuery = queryProductId
          ? list.find((p) => String(p.id) === String(queryProductId))
          : undefined;
        const initialTranche = fromQuery || list[0];
        setSelectedProductId(initialTranche?.id || "");
      } catch (err) {
        if (active) console.error("Asset fetch error:", err);
      } finally {
        if (active) setLoading(false);
      }
    };

    loadAsset();

    return () => {
      active = false;
    };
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

  const activeStructureLabel =
    activeProduct?.offeringStructure || "Structured Product";
  const activeTrancheName = activeProduct?.productName || "Primary Tranche";
  const activeOfferingStatus = activeProduct?.offeringStatus || "DRAFT";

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
        <section
          aria-label="Choose Investment Tranche"
          style={{
            padding: "18px 20px",
            marginBottom: "18px",
            borderRadius: "16px",
            backgroundColor: "#ffffff",
            border: "1px solid #e2e8f0",
            boxShadow: "0 4px 20px rgba(15, 23, 42, 0.04)",
          }}
        >
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "12px",
              marginBottom: "14px",
            }}
          >
            <div>
              <div
                style={{
                  fontSize: "11px",
                  fontWeight: 700,
                  letterSpacing: "0.06em",
                  textTransform: "uppercase",
                  color: "#475569",
                  marginBottom: "4px",
                }}
              >
                Choose Investment Tranche & Structure
              </div>
              <div
                style={{
                  fontSize: "15px",
                  fontWeight: 700,
                  color: "#0f172a",
                }}
              >
                Selected:{" "}
                <span style={{ color: "#047857" }}>{activeTrancheName}</span>
                <span
                  style={{
                    marginLeft: "8px",
                    padding: "2px 8px",
                    borderRadius: "999px",
                    fontSize: "11px",
                    fontWeight: 600,
                    backgroundColor: "#ecfdf5",
                    color: "#065f46",
                    border: "1px solid #a7f3d0",
                  }}
                >
                  {activeStructureLabel}
                </span>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "8px",
                fontSize: "12px",
                color: "#334155",
              }}
            >
              <span
                style={{
                  padding: "4px 10px",
                  borderRadius: "8px",
                  backgroundColor: "#f8fafc",
                  border: "1px solid #e2e8f0",
                  fontWeight: 600,
                }}
              >
                Status: {activeOfferingStatus}
              </span>
              <span
                style={{
                  padding: "4px 10px",
                  borderRadius: "8px",
                  backgroundColor: "#f8fafc",
                  border: "1px solid #e2e8f0",
                }}
              >
                Legal: {activeProduct?.legalReviewStatus || "PENDING_REVIEW"}
              </span>
              <span
                style={{
                  padding: "4px 10px",
                  borderRadius: "8px",
                  backgroundColor: "#f8fafc",
                  border: "1px solid #e2e8f0",
                }}
              >
                Shariah:{" "}
                {activeProduct?.shariahReviewStatus || "PENDING_REVIEW"}
              </span>
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
              gap: "12px",
            }}
          >
            {products.map((prod, index) => {
              const isSelected = activeProduct?.id === prod.id;
              const status = prod.offeringStatus || "DRAFT";
              const isActive = status === "ACTIVE";
              const prodMin =
                Number(prod.minimumInvestment) ||
                (Number(prod.unitPrice) > 0 ? Number(prod.unitPrice) : 0);
              const prodYield = prod.expectedYield ?? asset.expectedYield ?? 8;
              const prodDuration = prod.durationMonths ?? asset.tenure ?? 12;

              return (
                <button
                  key={prod.id}
                  type="button"
                  onClick={() => setSelectedProductId(prod.id)}
                  aria-pressed={isSelected}
                  style={{
                    textAlign: "left",
                    padding: "14px 16px",
                    borderRadius: "12px",
                    cursor: "pointer",
                    transition: "all 150ms ease",
                    backgroundColor: isSelected ? "#f0fdf4" : "#f8fafc",
                    border: isSelected
                      ? "2px solid #059669"
                      : "1px solid #e2e8f0",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "8px",
                      marginBottom: "6px",
                    }}
                  >
                    <span
                      style={{
                        fontSize: "11px",
                        fontWeight: 700,
                        color: isSelected ? "#047857" : "#64748b",
                      }}
                    >
                      TRANCHE {index + 1}
                    </span>
                    <span
                      style={{
                        fontSize: "11px",
                        fontWeight: 700,
                        padding: "2px 8px",
                        borderRadius: "999px",
                        backgroundColor: isActive ? "#dcfce7" : "#f1f5f9",
                        color: isActive ? "#166534" : "#475569",
                      }}
                    >
                      {status}
                    </span>
                  </div>

                  <div
                    style={{
                      fontSize: "14px",
                      fontWeight: 700,
                      color: "#0f172a",
                      marginBottom: "4px",
                    }}
                  >
                    {prod.productName || `Tranche ${index + 1}`}
                  </div>

                  <div
                    style={{
                      fontSize: "12px",
                      fontWeight: 600,
                      color: isSelected ? "#065f46" : "#475569",
                      marginBottom: "10px",
                    }}
                  >
                    Structure: {prod.offeringStructure || "Structured Product"}
                  </div>

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: "8px",
                      paddingTop: "8px",
                      borderTop: "1px solid rgba(148, 163, 184, 0.25)",
                      fontSize: "12px",
                      color: "#1e293b",
                    }}
                  >
                    <span>
                      Yield: <strong>{prodYield}%</strong>
                    </span>
                    <span>
                      Term: <strong>{prodDuration}m</strong>
                    </span>
                    {prodMin > 0 && (
                      <span>
                        Min: <strong>{formatSar(prodMin)}</strong>
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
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
          minInvest={formatSar(uiData.minInvest)}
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
