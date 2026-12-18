"use client";

import { useEffect, useMemo, useState } from "react";
import styles from "../components/investors/styles/Investors.module.css";
import InvestorsTable from "../components/investors/InvestorsTable";
import InvestorDetailDrawer from "../components/investors/InvestorProfileDrawer";
import InvestorLifecycle from "../components/investors/InvestorLifeCycle";
import Withdrawals from "../components/investors/WithdrawelRequests";
import InvestorKPI from "../components/investors/InvestorKPI";
import {
  getPartnerInvestors,
  getPartnerInvestmentProducts,
  getWithdrawals,
} from "@/app/integrations/api/asset";

function extractTrancheNameFromRaw(raw: any): string | null {
  const candidates = [
    raw?.trancheName,
    raw?.tranche_name,
    raw?.productName,
    raw?.product_name,
    raw?.tranche?.name,
    raw?.tranche?.productName,
    raw?.tranche?.title,
    raw?.product?.productName,
    raw?.product?.name,
    raw?.product?.offeringStructure,
    raw?.investmentProduct?.productName,
    raw?.investmentProduct?.name,
    raw?.investmentProduct?.offeringStructure,
    raw?.investment?.product?.productName,
    raw?.investment?.product?.name,
    raw?.investment?.trancheName,
  ];

  for (const val of candidates) {
    if (typeof val === "string" && val.trim()) {
      return val.trim();
    }
  }
  return null;
}

function extractProductIdFromRaw(raw: any): string | null {
  return (
    raw?.productId ??
    raw?.product_id ??
    raw?.trancheId ??
    raw?.tranche_id ??
    raw?.product?.id ??
    raw?.tranche?.id ??
    raw?.investmentProduct?.id ??
    raw?.investment?.productId ??
    raw?.investment?.product?.id ??
    null
  );
}

function normalizeInvestorRecord(
  raw: any,
  index: number,
  productNameMap: Map<string, string>,
) {
  const product =
    raw?.product || raw?.investmentProduct || raw?.investment?.product || null;
  const assetTitle =
    typeof raw?.asset === "string"
      ? raw.asset
      : raw?.assetTitle ||
        raw?.asset?.title ||
        raw?.investment?.asset?.title ||
        "Tokenized RWA Asset";

  const productId = extractProductIdFromRaw(raw);
  const trancheName =
    extractTrancheNameFromRaw(raw) ||
    (productId ? productNameMap.get(String(productId)) || null : null);

  return {
    id: raw?.id || `inv-${index}`,
    investorId: raw?.investorId || raw?.userId || raw?.id,
    name:
      raw?.name ||
      raw?.investorName ||
      raw?.user?.name ||
      raw?.email ||
      "Investor Participant",
    email: raw?.email || raw?.user?.email || "",
    walletAddress: raw?.walletAddress || raw?.user?.walletAddress || "",
    asset: assetTitle,
    productId,
    trancheName,
    currency:
      raw?.currency || product?.currency || raw?.asset?.currency || "SAR",
    invested: Number(raw?.invested ?? raw?.amount ?? 0),
    units: raw?.units ?? raw?.quantity ?? undefined,
    ownership: raw?.ownership || raw?.ownershipShare || "0.00%",
    kycStatus: raw?.kycStatus || raw?.investor?.kycStatus || "VERIFIED",
    settlementMode: raw?.settlementMode || undefined,
    status: raw?.status || "ACTIVE",
    expectedYield:
      raw?.expectedYield ?? raw?.roi ?? product?.expectedYield ?? undefined,
  };
}

function normalizeWithdrawalRecord(
  raw: any,
  index: number,
  productNameMap: Map<string, string>,
) {
  const product = raw?.product || raw?.investmentProduct || null;
  const productId = extractProductIdFromRaw(raw);
  const trancheName =
    extractTrancheNameFromRaw(raw) ||
    (productId ? productNameMap.get(String(productId)) || null : null);

  return {
    id: raw?.id || `wd-${index}`,
    investorName:
      raw?.investorName || raw?.investor?.name || raw?.user?.name || "",
    asset:
      typeof raw?.asset === "string"
        ? raw.asset
        : raw?.assetTitle || raw?.asset?.title || "RWA Asset",
    productId,
    trancheName,
    currency:
      raw?.currency || product?.currency || raw?.asset?.currency || "SAR",
    amount: Number(raw?.amount ?? 0),
    status: raw?.status || "PENDING",
  };
}

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? "");
  const safeStr = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safeStr.replace(/"/g, '""')}"`;
}

export default function PartnerInvestorsPage() {
  const [investors, setInvestors] = useState<any[]>([]);
  const [withdrawals, setWithdrawals] = useState<any[]>([]);
  const [selectedInvestor, setSelectedInvestor] = useState<any>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTranche, setSelectedTranche] = useState<string>("ALL");

  useEffect(() => {
    let active = true;
    const loadData = async () => {
      try {
        const [invRes, wdRes, productsRes] = await Promise.all([
          getPartnerInvestors(),
          getWithdrawals(),
          getPartnerInvestmentProducts().catch(() => []),
        ]);
        if (!active) return;

        const productList = Array.isArray(productsRes)
          ? productsRes
          : productsRes?.products || productsRes?.data || [];

        const productNameMap = new Map<string, string>();
        for (const p of productList) {
          const id = p?.id || p?.productId;
          const label = p?.productName || p?.name || p?.offeringStructure;
          if (id && label) {
            productNameMap.set(String(id), String(label).trim());
          }
        }

        const normInv = (Array.isArray(invRes) ? invRes : []).map((r, i) =>
          normalizeInvestorRecord(r, i, productNameMap),
        );
        const normWd = (Array.isArray(wdRes) ? wdRes : []).map((r, i) =>
          normalizeWithdrawalRecord(r, i, productNameMap),
        );

        setInvestors(normInv);
        setWithdrawals(normWd);
      } catch (err) {
        if (active) {
          console.error("Failed to load partner investors data:", err);
        }
      }
    };
    loadData();
    return () => {
      active = false;
    };
  }, []);

  const trancheOptions = useMemo(() => {
    const map = new Map<string, string>();
    investors.forEach((inv) => {
      if (inv.productId || inv.trancheName) {
        const key = String(inv.productId || inv.trancheName);
        if (!map.has(key)) {
          map.set(key, inv.trancheName || `Tranche (${key.slice(0, 8)}…)`);
        }
      }
    });
    return Array.from(map.entries());
  }, [investors]);

  const filteredInvestors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return investors.filter((inv) => {
      const trancheKey = String(inv.productId || inv.trancheName || "");
      const matchesTranche =
        selectedTranche === "ALL" || trancheKey === selectedTranche;
      const matchesSearch =
        !q ||
        String(inv.name || "")
          .toLowerCase()
          .includes(q) ||
        String(inv.email || "")
          .toLowerCase()
          .includes(q) ||
        String(inv.asset || "")
          .toLowerCase()
          .includes(q) ||
        String(inv.trancheName || "")
          .toLowerCase()
          .includes(q);
      return matchesTranche && matchesSearch;
    });
  }, [investors, searchQuery, selectedTranche]);

  const filteredWithdrawals = useMemo(() => {
    if (selectedTranche === "ALL") return withdrawals;
    return withdrawals.filter(
      (w) => String(w.productId || w.trancheName || "") === selectedTranche,
    );
  }, [withdrawals, selectedTranche]);

  const activeCurrency =
    filteredInvestors[0]?.currency ||
    investors[0]?.currency ||
    withdrawals[0]?.currency ||
    "SAR";

  const handleSelectInvestor = (investor: any) => {
    setSelectedInvestor(investor);
    setDrawerOpen(true);
  };

  const handleExportCsv = () => {
    const headers = [
      "Investor",
      "Email",
      "Asset",
      "Tranche",
      "Product ID",
      "KYC Status",
      "Currency",
      "Invested",
      "Ownership",
      "Status",
    ];
    const rows = filteredInvestors.map((inv) =>
      [
        inv.name,
        inv.email || "",
        inv.asset,
        inv.trancheName || "",
        inv.productId || "",
        inv.kycStatus || "",
        inv.currency || activeCurrency,
        inv.invested ?? 0,
        inv.ownership || "",
        inv.status || "",
      ]
        .map(escapeCsvCell)
        .join(","),
    );
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `remzik-cap-table-${selectedTranche.toLowerCase()}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className={styles.wrapper}>
      <div className={styles.headerBlock}>
        <div>
          <div className={styles.breadcrumb}>
            Remzik Protocol / Partner Portal
          </div>
          <h2 className={styles.pageTitle}>
            Investor <span style={{ color: "#059669" }}>Relations</span>
          </h2>
          <p className={styles.pageSubtitle}>
            Monitor tranche allocations, investor eligibility, lifecycle stage,
            and withdrawal requests.
          </p>
        </div>

        <div
          style={{
            display: "flex",
            gap: 10,
            flexWrap: "wrap",
            alignItems: "center",
          }}
        >
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search investor, asset, tranche..."
            style={{
              padding: "8px 12px",
              borderRadius: 8,
              border: "1px solid #cbd5e1",
              fontSize: 13,
              minWidth: 210,
              background: "#fff",
              color: "#0f172a",
            }}
          />

          <select
            value={selectedTranche}
            onChange={(e) => setSelectedTranche(e.target.value)}
            style={{
              padding: "8px 12px",
              borderRadius: 8,
              border: "1px solid #cbd5e1",
              fontSize: 13,
              background: "#fff",
              color: "#0f172a",
            }}
          >
            <option value="ALL">All Tranches</option>
            {trancheOptions.map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleExportCsv}
            style={{
              padding: "8px 14px",
              borderRadius: 8,
              border: "none",
              background: "#059669",
              color: "#fff",
              fontWeight: 600,
              fontSize: 13,
              cursor: "pointer",
            }}
          >
            Export CSV
          </button>
        </div>
      </div>

      <InvestorKPI
        investors={filteredInvestors}
        withdrawals={filteredWithdrawals}
        currency={activeCurrency}
      />

      {selectedInvestor && <InvestorLifecycle investor={selectedInvestor} />}

      <div className={styles.contentGrid}>
        <div className={styles.mainTableSection}>
          <InvestorsTable
            investors={filteredInvestors}
            onSelect={handleSelectInvestor}
            defaultCurrency={activeCurrency}
          />
        </div>
        <div className={styles.sidebarWithdrawals}>
          <Withdrawals
            withdrawals={filteredWithdrawals}
            defaultCurrency={activeCurrency}
          />
        </div>
      </div>

      <InvestorDetailDrawer
        investor={selectedInvestor}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        defaultCurrency={activeCurrency}
      />
    </div>
  );
}
