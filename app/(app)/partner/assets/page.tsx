"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import styles from "./styles/Asset.module.css";
import AssetCard from "./AssetCard";
import AssetsFilter from "./AssetFilter";
import SubmitAssetModal from "./SubmitAssetModal";
import StructureProductModal, {
  type CreateInvestmentProductPayload,
} from "./StructureProductModal";
import Alert from "@/app/integrations/Alert/Alert";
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
import {
  Building2,
  Calendar,
  Layers,
  Plus,
  Scale,
  ShieldCheck,
} from "lucide-react";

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

function getReviewPillStyle(status?: string): React.CSSProperties {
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

function getOfferingStatusStyle(status?: string): React.CSSProperties {
  const base: React.CSSProperties = {
    padding: "4px 10px",
    borderRadius: "999px",
    fontSize: "11px",
    fontWeight: 700,
    letterSpacing: "0.04em",
    textTransform: "uppercase",
  };

  if (status === "ACTIVE" || status === "FUNDED") {
    return {
      ...base,
      backgroundColor: "#ecfdf5",
      color: "#065f46",
      border: "1px solid #6ee7b7",
    };
  }
  if (status === "REJECTED" || status === "CLOSED") {
    return {
      ...base,
      backgroundColor: "#fef2f2",
      color: "#991b1b",
      border: "1px solid #fca5a5",
    };
  }
  return {
    ...base,
    backgroundColor: "#f1f5f9",
    color: "#334155",
    border: "1px solid #cbd5e1",
  };
}

const metricBoxStyle: React.CSSProperties = {
  padding: "10px 12px",
  borderRadius: "8px",
  backgroundColor: "#f8fafc",
  border: "1px solid #e2e8f0",
  display: "flex",
  flexDirection: "column",
  gap: "4px",
};

const metricLabelStyle: React.CSSProperties = {
  fontSize: "10px",
  fontWeight: 700,
  letterSpacing: "0.05em",
  textTransform: "uppercase",
  color: "#64748b",
};

const metricValueStyle: React.CSSProperties = {
  fontSize: "13px",
  fontWeight: 700,
  color: "#0f172a",
  fontVariantNumeric: "tabular-nums",
};

export default function PartnerAssetsPage() {
  const [assets, setAssets] = useState<PartnerAssetRecord[]>([]);
  const [products, setProducts] = useState<InvestmentProductDraft[]>([]);
  const [activeTab, setActiveTab] = useState<"ASSETS" | "PRODUCTS">("ASSETS");
  const [currency, setCurrency] = useState<string>("SAR");
  const [orgRole, setOrgRole] = useState<OrganizationRole | null>(null);
  const [hasOrganization, setHasOrganization] = useState<boolean>(false);
  const [orgContextLoaded, setOrgContextLoaded] = useState<boolean>(false);
  const [pageError, setPageError] = useState<string>("");
  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState("");
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [selectedAssetForProduct, setSelectedAssetForProduct] =
    useState<PartnerAssetRecord | null>(null);

  const canCreateOrStructure =
    orgContextLoaded &&
    hasOrganization &&
    orgRole !== null &&
    ASSET_WRITER_ROLES.includes(orgRole);

  const fetchAssets = useCallback(async (isActive?: () => boolean) => {
    const canUpdate = () => (isActive ? isActive() : true);
    try {
      const res = await getPartnerAssets();
      if (!canUpdate()) return;
      setAssets(Array.isArray(res) ? res : []);
      setPageError("");
    } catch (err: any) {
      if (!canUpdate()) return;
      console.error("Error fetching partner assets:", err);
      setPageError(
        err?.response?.data?.message ||
          "Unable to load partner assets. Please refresh or verify your organization scope.",
      );
    }
  }, []);

  const fetchProducts = useCallback(async (isActive?: () => boolean) => {
    const canUpdate = () => (isActive ? isActive() : true);
    try {
      const res = await getPartnerInvestmentProducts();
      if (!canUpdate()) return;
      const list = Array.isArray(res) ? res.map(normalizeProduct) : [];
      setProducts(list);
    } catch (err: any) {
      if (!canUpdate()) return;
      console.error("Error fetching partner investment products:", err);
      setPageError((prev) =>
        prev
          ? prev
          : err?.response?.data?.message ||
            "Unable to load investment products.",
      );
    }
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.all([fetchAssets(() => active), fetchProducts(() => active)]);
    return () => {
      active = false;
    };
  }, [fetchAssets, fetchProducts]);

  useEffect(() => {
    let active = true;
    const loadOrgContext = async () => {
      try {
        const [orgRes, user] = await Promise.all([
          getMyOrganization().catch(() => null),
          getCurrentUser().catch(() => null),
        ]);
        if (!active) return;

        setHasOrganization(Boolean(orgRes?.organization));
        setOrgRole(orgRes?.currentRole ?? null);

        const orgCurrency =
          orgRes?.organization?.defaultCurrency ||
          (user as any)?.organization?.currency ||
          (user as any)?.currency ||
          "SAR";
        setCurrency(String(orgCurrency));
      } catch {
        if (!active) return;
        setHasOrganization(false);
        setOrgRole(null);
      } finally {
        if (active) {
          setOrgContextLoaded(true);
        }
      }
    };
    loadOrgContext();
    return () => {
      active = false;
    };
  }, []);

  const handleSaveProduct = async (
    payload: CreateInvestmentProductPayload,
    _existingId?: string,
  ) => {
    if (!selectedAssetForProduct || !canCreateOrStructure) {
      throw new Error(
        "You are not authorized to structure investment products in this organization.",
      );
    }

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
    const matchesStage = stageFilter
      ? String(a.stage || "").toLowerCase() === stageFilter.toLowerCase()
      : true;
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

      {pageError && (
        <div style={{ marginBottom: "14px" }}>
          <Alert
            type="error"
            message={pageError}
            onClose={() => setPageError("")}
          />
        </div>
      )}

      {orgContextLoaded && !hasOrganization && (
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "12px",
            padding: "14px 18px",
            borderRadius: "10px",
            border: "1px solid #fde68a",
            backgroundColor: "#fffbeb",
            marginBottom: "14px",
          }}
        >
          <div style={{ fontSize: "13px", color: "#78350f" }}>
            <strong>Organization Required:</strong> Register or join an active
            organization before onboarding real-estate assets or structuring
            investment tranches.
          </div>
          <Link
            href="/partner/organization"
            style={{
              padding: "8px 14px",
              borderRadius: "8px",
              backgroundColor: "#063b27",
              color: "#ffffff",
              fontSize: "12px",
              fontWeight: 600,
              textDecoration: "none",
            }}
          >
            Configure Organization
          </Link>
        </div>
      )}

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
            fontVariantNumeric: "tabular-nums",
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
            fontVariantNumeric: "tabular-nums",
          }}
        >
          Investment Products ({products.length})
        </button>
      </div>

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
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(360px, 1fr))",
            gap: "16px",
          }}
        >
          {filteredProducts.length > 0 ? (
            filteredProducts.map((prod) => {
              const parentAsset = assets.find((a) => a.id === prod.assetId);
              const structureLabel = String(
                prod.offeringStructure || "MURABAHA",
              ).replaceAll("_", " ");

              return (
                <div
                  key={prod.id}
                  style={{
                    backgroundColor: "#ffffff",
                    border: "1px solid #e2e8f0",
                    borderRadius: "12px",
                    padding: "18px",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    gap: "14px",
                    boxShadow: "0 1px 2px rgba(15, 23, 42, 0.04)",
                  }}
                >
                  <div>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        gap: "10px",
                        marginBottom: "8px",
                      }}
                    >
                      <div>
                        <h4
                          style={{
                            margin: 0,
                            fontSize: "16px",
                            fontWeight: 700,
                            color: "#0f172a",
                          }}
                        >
                          {prod.productName}
                        </h4>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "6px",
                            marginTop: "5px",
                            fontSize: "12px",
                            color: "#475569",
                          }}
                        >
                          <Building2 size={13} color="#059669" />
                          <span style={{ fontWeight: 600 }}>
                            {parentAsset?.name || prod.assetId}
                          </span>
                          <span>&bull;</span>
                          <span
                            style={{
                              fontWeight: 600,
                              color: "#065f46",
                              backgroundColor: "#f0fdf4",
                              padding: "1px 7px",
                              borderRadius: "6px",
                              border: "1px solid #bbf7d0",
                              fontSize: "11px",
                            }}
                          >
                            {structureLabel}
                          </span>
                        </div>
                      </div>

                      <span style={getOfferingStatusStyle(prod.offeringStatus)}>
                        {prod.offeringStatus.replaceAll("_", " ")}
                      </span>
                    </div>

                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "1fr 1fr",
                        gap: "8px",
                        marginTop: "12px",
                      }}
                    >
                      <div style={metricBoxStyle}>
                        <span style={metricLabelStyle}>Target Raise</span>
                        <span style={metricValueStyle}>
                          {formatCurrency(prod.targetRaise, currency)}
                        </span>
                      </div>

                      <div style={metricBoxStyle}>
                        <span style={metricLabelStyle}>Minimum Ticket</span>
                        <span style={metricValueStyle}>
                          {formatCurrency(prod.minimumInvestment, currency)}
                        </span>
                      </div>

                      <div style={metricBoxStyle}>
                        <span style={metricLabelStyle}>Tenor</span>
                        <span
                          style={{
                            ...metricValueStyle,
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "5px",
                          }}
                        >
                          <Calendar size={13} color="#64748b" />
                          {prod.durationMonths} Months
                        </span>
                      </div>

                      <div style={metricBoxStyle}>
                        <span style={metricLabelStyle}>Expected Yield</span>
                        <span
                          style={{
                            ...metricValueStyle,
                            color: "#047857",
                          }}
                        >
                          {prod.expectedYield > 0
                            ? `${prod.expectedYield}% APY`
                            : "—"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div
                    style={{
                      paddingTop: "12px",
                      borderTop: "1px solid #f1f5f9",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "8px",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                        flexWrap: "wrap",
                      }}
                    >
                      <span style={getReviewPillStyle(prod.legalReviewStatus)}>
                        <Scale size={11} />
                        Legal: {prod.legalReviewStatus.replaceAll("_", " ")}
                      </span>

                      <span
                        style={getReviewPillStyle(prod.shariahReviewStatus)}
                      >
                        <ShieldCheck size={11} />
                        Shariah: {prod.shariahReviewStatus.replaceAll("_", " ")}
                      </span>
                    </div>

                    <span
                      style={{
                        fontSize: "11px",
                        fontWeight: 600,
                        color: "#64748b",
                        textTransform: "uppercase",
                      }}
                    >
                      {prod.eligibilityTier}
                    </span>
                  </div>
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

      {showSubmitModal && canCreateOrStructure && (
        <SubmitAssetModal
          currency={currency}
          onSuccess={() => {
            void fetchAssets();
          }}
          onClose={() => setShowSubmitModal(false)}
        />
      )}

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
