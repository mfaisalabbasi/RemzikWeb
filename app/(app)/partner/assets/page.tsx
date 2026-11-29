"use client";

import { useCallback, useEffect, useState } from "react";
import styles from "./styles/Asset.module.css";
import AssetCard from "./AssetCard";
import AssetsFilter from "./AssetFilter";
import SubmitAssetModal from "./SubmitAssetModal";
import StructureProductModal, {
  type CreateInvestmentProductPayload,
} from "./StructureProductModal";
import {
  createInvestmentProduct,
  getPartnerAssets,
  getPartnerInvestmentProducts,
} from "@/app/integrations/api/asset";
import { getCurrentUser } from "@/app/integrations/api/auth";
import {
  getMyOrganization,
  type OrganizationRole,
} from "@/app/integrations/api/organization";
import { formatCurrency } from "@/app/integrations/utils/currency";
import type {
  InvestmentProductDraft,
  PartnerAssetRecord,
} from "@/app/integrations/types/asset-product";
import { Layers, Plus, ShieldCheck } from "lucide-react";

const ASSET_WRITER_ROLES: OrganizationRole[] = ["ORG_ADMIN", "ORIGINATOR"];

const normalizeProduct = (raw: any): InvestmentProductDraft => ({
  id: raw.id,
  assetId: raw.assetId ?? raw.asset?.id ?? "",
  productName: raw.productName,
  offeringStructure: raw.offeringStructure,
  minimumInvestment: Number(raw.minimumInvestment ?? 0),
  targetRaise: Number(raw.targetRaise ?? 0),
  durationMonths: Number(raw.durationMonths ?? 0),
  expectedYield: Number(raw.expectedYield ?? 0),
  managementFeePercent: Number(raw.managementFeePercent ?? 0),
  eligibilityTier: raw.eligibilityTier ?? "INSTITUTIONAL",
  riskDisclosureSummary: raw.riskDisclosureSummary ?? "",
  legalReviewStatus: raw.legalReviewStatus ?? "PENDING_REVIEW",
  shariahReviewStatus: raw.shariahReviewStatus ?? "PENDING_REVIEW",
  offeringStatus: raw.offeringStatus ?? "PENDING_APPROVAL",
  updatedAt: raw.updatedAt ?? new Date().toISOString(),
});

export default function PartnerAssetsPage() {
  const [assets, setAssets] = useState<PartnerAssetRecord[]>([]);
  const [products, setProducts] = useState<InvestmentProductDraft[]>([]);
  const [activeTab, setActiveTab] = useState<"ASSETS" | "PRODUCTS">("ASSETS");
  const [currency, setCurrency] = useState<string>("SAR");
  const [orgRole, setOrgRole] = useState<OrganizationRole | null>(null);
  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState("");
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [selectedAssetForProduct, setSelectedAssetForProduct] =
    useState<PartnerAssetRecord | null>(null);

  const canCreateOrStructure = orgRole
    ? ASSET_WRITER_ROLES.includes(orgRole)
    : true;

  const fetchAssets = useCallback(async () => {
    try {
      const res = await getPartnerAssets();
      setAssets(Array.isArray(res) ? res : []);
    } catch (err) {
      console.error("Error fetching partner assets:", err);
    }
  }, []);

  const fetchProducts = useCallback(async () => {
    try {
      const res = await getPartnerInvestmentProducts();
      const list = Array.isArray(res) ? res.map(normalizeProduct) : [];
      setProducts(list);
    } catch (err) {
      console.error("Error fetching partner investment products:", err);
    }
  }, []);

  useEffect(() => {
    fetchAssets();
    fetchProducts();
  }, [fetchAssets, fetchProducts]);

  useEffect(() => {
    const loadOrgContext = async () => {
      try {
        const [orgRes, user] = await Promise.all([
          getMyOrganization().catch(() => null),
          getCurrentUser().catch(() => null),
        ]);
        if (orgRes?.currentRole) {
          setOrgRole(orgRes.currentRole);
        }
        const orgCurrency =
          orgRes?.organization?.defaultCurrency ||
          (user as any)?.organization?.currency ||
          (user as any)?.currency ||
          "SAR";
        setCurrency(String(orgCurrency));
      } catch {
        // Keep default SAR
      }
    };
    loadOrgContext();
  }, []);

  const handleSaveProduct = async (
    payload: CreateInvestmentProductPayload,
    _existingId?: string,
  ) => {
    if (!selectedAssetForProduct || !canCreateOrStructure) return;

    const created = await createInvestmentProduct(
      selectedAssetForProduct.id,
      payload,
    );
    const normalized = normalizeProduct({
      ...created,
      assetId:
        created.assetId ?? created.asset?.id ?? selectedAssetForProduct.id,
    });

    setProducts((prev) => [
      normalized,
      ...prev.filter((p) => p.id !== normalized.id),
    ]);
    await Promise.all([fetchAssets(), fetchProducts()]);
  };

  const filteredAssets = assets.filter((a) => {
    if (!a || !a.name) return false;
    const query = search.trim().toLowerCase();
    const matchesSearch = query
      ? a.name.toLowerCase().includes(query) ||
        String(a.type || "")
          .toLowerCase()
          .includes(query) ||
        String(a.location || "")
          .toLowerCase()
          .includes(query)
      : true;
    const matchesStage = stageFilter ? a.stage === stageFilter : true;
    return matchesSearch && matchesStage;
  });

  const filteredProducts = products.filter((p) => {
    const query = search.trim().toLowerCase();
    if (!query) return true;
    const parentAsset = assets.find((a) => a.id === p.assetId);
    return (
      p.productName.toLowerCase().includes(query) ||
      p.offeringStructure.toLowerCase().includes(query) ||
      String(parentAsset?.name || "")
        .toLowerCase()
        .includes(query)
    );
  });

  return (
    <div className={styles.wrapper}>
      {/* Header */}
      <div className={styles.headerWrapper}>
        <div>
          <div className={styles.breadcrumb}>
            Remzik Protocol / Partner Portal &bull; {currency}
            {orgRole ? ` • ${orgRole}` : ""}
          </div>
          <h1 className={styles.pageTitle}>
            Assets &amp;{" "}
            <span style={{ color: "#059669" }}>Investment Products</span>
          </h1>
          <p className={styles.pageSubtitle}>
            Manage physical real-estate diligence separately from structured
            investment products, eligibility terms, and Legal &amp; Islamic
            Finance reviews.
          </p>
        </div>

        {canCreateOrStructure && (
          <button
            className={styles.submitButton}
            onClick={() => setShowSubmitModal(true)}
            type="button"
          >
            <Plus size={16} /> Onboard New Asset
          </button>
        )}
      </div>

      {/* Asset vs Investment Product Scope Switcher */}
      <div
        style={{
          display: "flex",
          gap: "10px",
          marginBottom: "14px",
          flexWrap: "wrap",
        }}
      >
        <button
          type="button"
          onClick={() => setActiveTab("ASSETS")}
          style={{
            padding: "8px 14px",
            borderRadius: "8px",
            border: "1px solid #cbd5e1",
            background: activeTab === "ASSETS" ? "#063b27" : "#ffffff",
            color: activeTab === "ASSETS" ? "#ffffff" : "#0f172a",
            fontWeight: 600,
            fontSize: "13px",
            cursor: "pointer",
          }}
        >
          Real-Estate Assets ({assets.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("PRODUCTS")}
          style={{
            padding: "8px 14px",
            borderRadius: "8px",
            border: "1px solid #cbd5e1",
            background: activeTab === "PRODUCTS" ? "#063b27" : "#ffffff",
            color: activeTab === "PRODUCTS" ? "#ffffff" : "#0f172a",
            fontWeight: 600,
            fontSize: "13px",
            cursor: "pointer",
          }}
        >
          Investment Products ({products.length})
        </button>
      </div>

      {/* Filters */}
      <AssetsFilter
        search={search}
        onSearchChange={setSearch}
        stageFilter={stageFilter}
        onStageChange={setStageFilter}
      />

      {activeTab === "ASSETS" ? (
        <div className={styles.assetGrid}>
          {filteredAssets.length > 0 ? (
            filteredAssets.map((a) => {
              const assetProducts = products.filter((p) => p.assetId === a.id);
              return (
                <AssetCard
                  key={a.id}
                  asset={a}
                  currency={currency}
                  productsCount={assetProducts.length}
                  latestProduct={assetProducts[0]}
                  onStructureProduct={
                    canCreateOrStructure
                      ? (targetAsset) => setSelectedAssetForProduct(targetAsset)
                      : () => {}
                  }
                />
              );
            })
          ) : (
            <div className={styles.emptyState}>
              <Layers size={32} color="#94a3b8" />
              <p>No assets found matching your criteria.</p>
            </div>
          )}
        </div>
      ) : (
        <div className={styles.assetGrid}>
          {filteredProducts.length > 0 ? (
            filteredProducts.map((prod) => {
              const parentAsset = assets.find((a) => a.id === prod.assetId);
              return (
                <div key={prod.id} className={styles.emptyState}>
                  <ShieldCheck size={24} color="#059669" />
                  <h4 style={{ margin: "6px 0 2px" }}>{prod.productName}</h4>
                  <p style={{ margin: "0 0 6px", fontSize: "13px" }}>
                    Asset: <strong>{parentAsset?.name || prod.assetId}</strong>{" "}
                    &bull; Structure: {prod.offeringStructure} &bull; Tenor:{" "}
                    {prod.durationMonths}m
                  </p>
                  <p style={{ margin: "0 0 6px", fontSize: "13px" }}>
                    Target: {formatCurrency(prod.targetRaise, currency)} &bull;
                    Min: {formatCurrency(prod.minimumInvestment, currency)}
                  </p>
                  <p style={{ margin: 0, fontSize: "12px", color: "#475569" }}>
                    Legal: {prod.legalReviewStatus.replaceAll("_", " ")} |
                    Islamic Finance:{" "}
                    {prod.shariahReviewStatus.replaceAll("_", " ")} | Status:{" "}
                    {prod.offeringStatus.replaceAll("_", " ")}
                  </p>
                </div>
              );
            })
          ) : (
            <div className={styles.emptyState}>
              <ShieldCheck size={32} color="#94a3b8" />
              <p>
                No structured investment products yet.{" "}
                {canCreateOrStructure
                  ? 'Click "Structure Product" on an approved asset card to create one.'
                  : "Contact an ORG_ADMIN or ORIGINATOR to structure a product."}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Asset Onboarding Modal */}
      {showSubmitModal && canCreateOrStructure && (
        <SubmitAssetModal
          currency={currency}
          onSuccess={fetchAssets}
          onClose={() => setShowSubmitModal(false)}
        />
      )}

      {/* Investment Product Structuring Modal */}
      {selectedAssetForProduct && canCreateOrStructure && (
        <StructureProductModal
          asset={selectedAssetForProduct}
          currency={currency}
          onSaveProduct={handleSaveProduct}
          onClose={() => setSelectedAssetForProduct(null)}
        />
      )}
    </div>
  );
}
