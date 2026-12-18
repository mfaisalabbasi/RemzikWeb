"use client";

import { useEffect, useState, useMemo } from "react";
import InvestmentCard from "./InvestmentCard";
import styles from "./Portfolio.module.css";
import { Briefcase, Search, X } from "lucide-react";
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

function normalizeTrancheName(
  baseTitle: string,
  rawTranche?: string | null,
): string | null {
  if (!rawTranche) return null;
  const trimmed = rawTranche.trim();
  if (!trimmed) return null;

  for (const sep of [" — ", " – ", " - "]) {
    const prefix = `${baseTitle}${sep}`;
    if (trimmed.toLowerCase().startsWith(prefix.toLowerCase())) {
      return trimmed.slice(prefix.length).trim() || trimmed;
    }
  }
  return trimmed;
}

export default function InvestmentList() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    let active = true;

    const fetchData = async () => {
      setLoading(true);
      try {
        const apiUrl = await getApiUrl();
        const res = await fetch(`${apiUrl}/investors/profile`, {
          credentials: "include",
          cache: "no-store",
        });
        const result = await res.json();
        if (active) setData(result);
      } catch (err) {
        if (active) console.error("Ledger Sync Error:", err);
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchData();

    return () => {
      active = false;
    };
  }, []);

  const investments = useMemo(() => {
    const rawList = Array.isArray(data?.investments) ? data.investments : [];
    return rawList.map((inv: any) => {
      const assetTitle =
        inv.asset?.title ||
        inv.assetTitle ||
        inv.title ||
        "Tokenized RWA Asset";
      const rawTranche =
        inv.trancheName ||
        inv.productName ||
        inv.product?.productName ||
        inv.product?.name ||
        null;
      const productId = inv.productId || inv.product?.id || null;
      const cleanTranche = normalizeTrancheName(assetTitle, rawTranche);

      return {
        ...inv,
        productId,
        trancheName: cleanTranche,
        productName: cleanTranche,
      };
    });
  }, [data]);

  const filteredInvestments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return investments;

    return investments.filter((inv: any) => {
      const assetTitle = (
        inv.asset?.title ||
        inv.assetTitle ||
        inv.title ||
        ""
      ).toLowerCase();
      const tranche = (inv.trancheName || inv.productName || "").toLowerCase();
      return assetTitle.includes(q) || tranche.includes(q);
    });
  }, [investments, searchQuery]);

  if (loading)
    return (
      <div className={styles.loadingState}>
        <div className={styles.loaderSpinner}></div>
        <span>Syncing Remzik Ledger...</span>
      </div>
    );

  const portfolioValue = Number(data?.portfolioValue || 0);
  const totalInvested = Number(data?.totalInvested || 0);
  const totalProfit = Number(
    data?.totalProfit || portfolioValue - totalInvested,
  );
  const isPositive = totalProfit >= 0;

  return (
    <div className={styles.portfolioWrapper}>
      <header className={styles.dashboardHeader}>
        <div className={styles.mainTitle}>
          <div className={styles.breadcrumb}>Remzik Protocol / Portfolio</div>
          <h1>
            Portfolio <span className={styles.accent}>Overview</span>
          </h1>
          <p>Institutional grade asset management & performance telemetry</p>
        </div>

        <div className={styles.summaryRibbon}>
          <div className={styles.statItem}>
            <label>Total Invested</label>
            <div className={styles.statValue}>
              SAR {totalInvested.toLocaleString()}
            </div>
          </div>

          <div className={styles.statDivider} />

          <div className={styles.statItem}>
            <label>Portfolio Value</label>
            <div className={`${styles.statValue} ${styles.growth}`}>
              SAR {portfolioValue.toLocaleString()}
            </div>
          </div>

          <div className={styles.statDivider} />

          <div className={styles.statItem}>
            <label>Profit / Loss</label>
            <div
              className={`${styles.statValue} ${isPositive ? styles.growth : styles.loss}`}
            >
              {isPositive ? "+ " : "- "}SAR{" "}
              {Math.abs(totalProfit).toLocaleString()}
            </div>
          </div>

          <div className={styles.statDivider} />

          <div className={styles.statItem}>
            <label>Active Assets</label>
            <div className={styles.statValue}>{investments.length}</div>
          </div>
        </div>
      </header>

      <div
        className={styles.sectionTitleRow}
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <Briefcase size={16} className={styles.accentIcon} />
          <h2>Tokenized Asset Vaults</h2>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            backgroundColor: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: "8px",
            padding: "6px 12px",
            minWidth: "260px",
          }}
        >
          <Search size={14} style={{ color: "#94a3b8" }} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by asset or tranche..."
            style={{
              border: "none",
              outline: "none",
              fontSize: "0.85rem",
              width: "100%",
              background: "transparent",
              color: "#0f172a",
            }}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              style={{
                border: "none",
                background: "transparent",
                cursor: "pointer",
                color: "#94a3b8",
                display: "flex",
              }}
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      <div className={styles.assetGrid}>
        {filteredInvestments.map((inv: any, index: number) => (
          <InvestmentCard
            key={`${inv.id}-${inv.productId || "base"}-${index}`}
            investment={inv}
          />
        ))}
      </div>
    </div>
  );
}
