"use client";

import { useEffect, useMemo, useState } from "react";
import styles from "./styles/Funding.module.css";
import FundingCard from "./FundingCard";
import FundingFilter, { type TrancheOption } from "./FundingFilter";
import {
  getPartnerFunding,
  getPartnerInvestmentProducts,
} from "@/app/integrations/api/asset";
import {
  getMyOrganization,
  type OrganizationRole,
} from "@/app/integrations/api/organization";
import { Layers } from "lucide-react";

function extractTrancheName(raw: any): string | null {
  const candidates = [
    raw?.trancheName,
    raw?.tranche_name,
    raw?.productName,
    raw?.product_name,
    raw?.product?.productName,
    raw?.product?.name,
    raw?.product?.offeringStructure,
    raw?.investmentProduct?.productName,
    raw?.investmentProduct?.name,
  ];
  for (const c of candidates) {
    if (typeof c === "string" && c.trim()) return c.trim();
  }
  return null;
}

function normalizeFundingRecord(
  raw: any,
  index: number,
  productMap: Map<string, string>,
) {
  const productId =
    raw?.productId ??
    raw?.product_id ??
    raw?.product?.id ??
    raw?.investmentProduct?.id ??
    null;

  const trancheName =
    extractTrancheName(raw) ||
    (productId ? productMap.get(String(productId)) || null : null);

  const assetTitle =
    typeof raw?.asset === "string"
      ? raw.asset
      : raw?.assetTitle || raw?.asset?.title || "Tokenized RWA Asset";

  const confirmedRaised = Number(
    raw?.confirmedRaised ?? raw?.settledAmount ?? raw?.raised ?? 0,
  );
  const pendingAmount = Number(
    raw?.pendingAmount ?? raw?.unsettledAmount ?? raw?.pending ?? 0,
  );

  return {
    id: raw?.id || `${assetTitle}-${productId || "base"}-${index}`,
    asset: assetTitle,
    productId,
    trancheName,
    currency:
      raw?.currency || raw?.product?.currency || raw?.asset?.currency || "SAR",
    target: Number(raw?.target ?? raw?.targetRaise ?? raw?.totalValue ?? 0),
    raised: confirmedRaised,
    pendingAmount,
    roi: Number(
      raw?.roi ?? raw?.expectedYield ?? raw?.product?.expectedYield ?? 0,
    ),
    investors: Number(raw?.investors ?? raw?.investorCount ?? 0),
    stage: raw?.stage || raw?.status || "Funding",
  };
}

export default function PartnerFundingPage() {
  const [funding, setFunding] = useState<any[]>([]);
  const [orgRole, setOrgRole] = useState<OrganizationRole | null>(null);
  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState("");
  const [trancheFilter, setTrancheFilter] = useState("ALL");

  useEffect(() => {
    let active = true;
    const fetchFunding = async () => {
      try {
        const [fundingRes, productsRes, orgRes] = await Promise.all([
          getPartnerFunding(),
          getPartnerInvestmentProducts().catch(() => []),
          getMyOrganization().catch(() => null),
        ]);
        if (!active) return;

        if (orgRes?.currentRole) {
          setOrgRole(orgRes.currentRole);
        }

        const products = Array.isArray(productsRes)
          ? productsRes
          : productsRes?.products || productsRes?.data || [];
        const productMap = new Map<string, string>();
        for (const p of products) {
          const id = p?.id || p?.productId;
          const label = p?.productName || p?.name || p?.offeringStructure;
          if (id && label) productMap.set(String(id), String(label).trim());
        }

        const list = Array.isArray(fundingRes)
          ? fundingRes
          : fundingRes?.funding || fundingRes?.data || [];
        setFunding(
          list.map((item: any, idx: number) =>
            normalizeFundingRecord(item, idx, productMap),
          ),
        );
      } catch (err) {
        console.error("Failed to fetch funding progress:", err);
      }
    };

    fetchFunding();
    return () => {
      active = false;
    };
  }, []);

  const trancheOptions: TrancheOption[] = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of funding) {
      if (item.productId || item.trancheName) {
        const key = String(item.productId || item.trancheName);
        if (!map.has(key)) {
          map.set(key, item.trancheName || `Tranche (${key.slice(0, 8)}…)`);
        }
      }
    }
    return Array.from(map.entries()).map(([id, label]) => ({ id, label }));
  }, [funding]);

  const filteredFunding = useMemo(() => {
    const q = search.trim().toLowerCase();
    return funding.filter((f) => {
      const assetStr = String(f.asset || "").toLowerCase();
      const trancheStr = String(f.trancheName || "").toLowerCase();
      const matchesSearch =
        !q || assetStr.includes(q) || trancheStr.includes(q);
      const matchesStage = stageFilter ? f.stage === stageFilter : true;
      const trancheKey = String(f.productId || f.trancheName || "");
      const matchesTranche =
        trancheFilter === "ALL" || trancheKey === trancheFilter;
      return matchesSearch && matchesStage && matchesTranche;
    });
  }, [funding, search, stageFilter, trancheFilter]);

  const summary = useMemo(() => {
    const currency =
      filteredFunding[0]?.currency || funding[0]?.currency || "SAR";
    const totalTarget = filteredFunding.reduce(
      (sum, f) => sum + (Number(f.target) || 0),
      0,
    );
    const totalConfirmed = filteredFunding.reduce(
      (sum, f) => sum + (Number(f.raised) || 0),
      0,
    );
    const totalPending = filteredFunding.reduce(
      (sum, f) => sum + (Number(f.pendingAmount) || 0),
      0,
    );
    return { currency, totalTarget, totalConfirmed, totalPending };
  }, [filteredFunding, funding]);

  return (
    <div className={styles.wrapper}>
      <div className={styles.headerBlock}>
        <div>
          <div className={styles.breadcrumb}>
            Remzik Protocol / Partner Portal
            {orgRole ? ` • ${orgRole}` : ""}
          </div>
          <h2 className={styles.pageTitle}>
            Funding <span style={{ color: "#059669" }}>Progress</span>
          </h2>
          <p className={styles.pageSubtitle}>
            Track tranche-level capital formation, confirmed allocations, and
            pending settlements across asset vaults.
          </p>
        </div>

        <div
          style={{ display: "flex", gap: 16, flexWrap: "wrap", fontSize: 13 }}
        >
          <div>
            <span style={{ color: "#64748b" }}>Target: </span>
            <strong>
              {summary.currency} {summary.totalTarget.toLocaleString()}
            </strong>
          </div>
          <div>
            <span style={{ color: "#64748b" }}>Confirmed Raised: </span>
            <strong style={{ color: "#059669" }}>
              {summary.currency} {summary.totalConfirmed.toLocaleString()}
            </strong>
          </div>
          <div>
            <span style={{ color: "#64748b" }}>Pending Settlement: </span>
            <strong style={{ color: "#d97706" }}>
              {summary.currency} {summary.totalPending.toLocaleString()}
            </strong>
          </div>
        </div>
      </div>

      <FundingFilter
        search={search}
        onSearchChange={setSearch}
        stageFilter={stageFilter}
        onStageChange={setStageFilter}
        trancheFilter={trancheFilter}
        onTrancheChange={setTrancheFilter}
        trancheOptions={trancheOptions}
      />

      <div className={styles.fundingGrid}>
        {filteredFunding.length > 0 ? (
          filteredFunding.map((f) => <FundingCard key={f.id} {...f} />)
        ) : (
          <div className={styles.emptyState}>
            <Layers size={32} color="#94a3b8" />
            <p className={styles.noData}>
              No funding records found matching your criteria.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
