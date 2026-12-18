"use client";

import React, { useEffect, useState, useCallback } from "react";
import styles from "../../components/assets/assets.module.css";
import { AssetSummary } from "../../components/assets/AssetSummary";
import { AssetGovernance } from "../../components/assets/AssetGovernance";
import { AssetContract } from "../../components/assets/AssetContract";
import { AssetValuation } from "../../components/assets/AssetValuation";
import { MarketActivityLog } from "../../components/assets/MarketActivityLog";
import { DocumentVault } from "../../components/assets/DocumentVault";
import { AuditLogDisplay } from "../../components/assets/AuditLogDisplay";
import { MarketMetrics } from "../../components/assets/MarketMetrics";
import { AssetProgressModule } from "../../components/assets/AssetProgressModule";
import { SecondaryMarketDashboard } from "../../components/assets/SecondaryMarketDashboard";
import { DistributionRegistry } from "../../components/assets/DistributionRegistry";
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

interface AssetParams {
  id: string;
}

export default function AssetDetail({
  params,
}: {
  params: Promise<AssetParams>;
}) {
  const resolvedParams = React.use(params);
  const assetId = resolvedParams.id;

  const [asset, setAsset] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedProductId, setSelectedProductId] = useState<string>("");

  const fetchAssetDetails = useCallback(async () => {
    try {
      const apiUrl = await getApiUrl();
      const res = await fetch(`${apiUrl}/admin/assets/${assetId}`, {
        credentials: "include",
      });

      if (!res.ok) throw new Error("Asset not found");

      const data = await res.json();
      setAsset(data);
    } catch (err) {
      console.error("Fetch Error:", err);
      setAsset(null);
    } finally {
      setLoading(false);
    }
  }, [assetId]);

  useEffect(() => {
    fetchAssetDetails();
  }, [fetchAssetDetails]);

  useEffect(() => {
    const products = Array.isArray(asset?.products) ? asset.products : [];
    if (
      products.length > 0 &&
      !products.some((p: any) => p.id === selectedProductId)
    ) {
      setSelectedProductId(products[0].id);
    } else if (products.length === 0 && selectedProductId !== "") {
      setSelectedProductId("");
    }
  }, [asset?.products, selectedProductId]);

  if (loading) {
    return (
      <div className={styles.loadingOverlay}>
        Initializing Secure Context...
      </div>
    );
  }

  if (!asset) {
    return (
      <div className={styles.errorState}>
        Asset Record Not Found: <code>{assetId}</code>
      </div>
    );
  }

  return (
    <main className={styles.assetsPage}>
      <header className={styles.detailHeader}>
        <div className={styles.headerLeft}>
          <span className={styles.breadcrumb}>
            Asset Management / {asset.type || "RWA"}
          </span>
          <h1>{asset.title}</h1>
          <code className={styles.assetIdBadge}>{asset.id}</code>
        </div>

        <div className={styles.headerActions}>
          <button type="button" className={styles.btnSecondary}>
            Export Report
          </button>

          <button
            type="button"
            className={styles.btnPrimary}
            onClick={() => fetchAssetDetails()}
          >
            Refresh Feed
          </button>
        </div>
      </header>

      {/* Row 1: Core Status & Tranche Governance Row */}
      <div className={styles.gridContainer}>
        <AssetSummary asset={asset} />

        <AssetProgressModule
          asset={asset}
          selectedProductId={selectedProductId}
        />

        <AssetGovernance
          asset={asset}
          onAction={fetchAssetDetails}
          selectedProductId={selectedProductId}
          onSelectProduct={setSelectedProductId}
        />
      </div>

      {/* Row 2: Financial & Contractual Row */}
      <div className={styles.gridContainer}>
        <MarketMetrics asset={asset} />
        <AssetContract asset={asset} />
        <AssetValuation asset={asset} />
      </div>

      {/* Row 3: Activity & Auditing Row */}
      <div className={styles.gridContainer}>
        <AuditLogDisplay assetId={asset.id} />
        <DistributionRegistry assetId={asset.id} />
        <MarketActivityLog assetId={asset.id} />
      </div>

      {/* Row 4: Secondary Market */}
      <div style={{ marginTop: "1.5rem" }}>
        <SecondaryMarketDashboard assetId={asset.id} />
      </div>

      {/* Row 5: Document Vault */}
      <div style={{ marginTop: "1.5rem" }}>
        <DocumentVault asset={asset} />
      </div>
    </main>
  );
}
