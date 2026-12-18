"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import styles from "./Portfolio.module.css";
import { ShieldCheck, ArrowUpRight } from "lucide-react";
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

export enum InvestmentStatus {
  PENDING = "PENDING",
  CONFIRMED = "CONFIRMED",
  CANCELLED = "CANCELLED",
  TOKENIZED = "TOKENIZED",
  FAILED = "FAILED",
}

interface InvestmentCardProps {
  investment: {
    id: string;
    assetId?: string;
    assetTitle?: string;
    productId?: string | null;
    productName?: string | null;
    trancheName?: string | null;
    amountInvested: number | string;
    roi?: number;
    status: string;
    image?: string;
  };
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

export default function InvestmentCard({ investment }: InvestmentCardProps) {
  const router = useRouter();
  const [liveDbStatus, setLiveDbStatus] = useState<string | null>(null);
  const lockedConfirmedRef = useRef<boolean>(false);

  const investmentId = investment?.id;
  const rawStatus = String(investment?.status || "")
    .trim()
    .toUpperCase();

  if (rawStatus === "CONFIRMED") {
    lockedConfirmedRef.current = true;
  }

  useEffect(() => {
    let isMounted = true;
    if (!investmentId) return;

    const loadDbStatus = async () => {
      try {
        const apiUrl = await getApiUrl();
        const res = await fetch(
          `${apiUrl}/investments/${encodeURIComponent(investmentId)}/db-status`,
          {
            credentials: "include",
          },
        );
        if (!res.ok) return;
        const data = await res.json();
        if (isMounted && data?.status) {
          setLiveDbStatus(String(data.status).trim().toUpperCase());
        }
      } catch (err) {
        if (isMounted) console.error("Live DB status fetch failed:", err);
      }
    };

    loadDbStatus();

    return () => {
      isMounted = false;
    };
  }, [investmentId]);

  if (!investment) return null;

  const validStatuses = Object.values(InvestmentStatus) as string[];
  const cleanInvestmentStatus = validStatuses.includes(rawStatus)
    ? rawStatus
    : rawStatus || InvestmentStatus.PENDING;

  const propEffectiveStatus = lockedConfirmedRef.current
    ? "CONFIRMED"
    : cleanInvestmentStatus;

  const effectiveStatus = liveDbStatus || propEffectiveStatus;
  const statusKey = effectiveStatus.toLowerCase();

  const {
    assetTitle = "Asset",
    productId,
    productName,
    trancheName,
    amountInvested,
    roi,
    image,
  } = investment;

  const cleanTrancheName = normalizeTrancheName(
    assetTitle,
    trancheName || productName,
  );

  const targetAssetId = investment.assetId || investment.id;

  const handleNavigateToAsset = () => {
    if (!targetAssetId) return;
    const query = productId
      ? `?productId=${encodeURIComponent(productId)}`
      : "";
    router.push(`/investor/assets/${targetAssetId}${query}`);
  };

  return (
    <div className={styles.assetCard}>
      <div
        className={styles.cardVisual}
        onClick={handleNavigateToAsset}
        style={{ cursor: "pointer" }}
      >
        <img src={image || "/slider/real-estate.jpg"} alt={assetTitle} />
        {roi !== undefined && <div className={styles.roiTag}>{roi}% APY</div>}
        <div className={styles.verifiedOverlay}>
          <ShieldCheck size={12} /> Verified Vault
        </div>
      </div>

      <div className={styles.cardDetails}>
        <div className={styles.cardHeader}>
          <div>
            <h4 onClick={handleNavigateToAsset} style={{ cursor: "pointer" }}>
              {assetTitle}
            </h4>
            {cleanTrancheName && (
              <span
                style={{
                  display: "inline-block",
                  marginTop: "2px",
                  fontSize: "0.72rem",
                  fontWeight: 700,
                  color: "#059669",
                }}
              >
                Tranche: {cleanTrancheName}
              </span>
            )}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <span
              className={`${styles.statusDot} ${styles[statusKey] || styles.pending}`}
            />
            <span
              style={{
                fontSize: "0.65rem",
                fontWeight: 700,
                textTransform: "uppercase",
                color: "#64748b",
              }}
            >
              {effectiveStatus}
            </span>
          </div>
        </div>

        <div className={styles.capitalRow}>
          <span className={styles.capLabel}>Principal Allocation</span>
          <span className={styles.capValue}>
            SAR {Number(amountInvested).toLocaleString()}
          </span>
        </div>

        <div className={styles.cardActions}>
          <button
            className={styles.secondaryBtn}
            onClick={handleNavigateToAsset}
          >
            View Performance
          </button>

          <button className={styles.textLink} onClick={handleNavigateToAsset}>
            Manage Asset{" "}
            <ArrowUpRight
              size={13}
              style={{ display: "inline", verticalAlign: "middle" }}
            />
          </button>
        </div>
      </div>
    </div>
  );
}
