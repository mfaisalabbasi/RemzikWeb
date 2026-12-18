"use client";

import styles from "../components/Dashboard/styles/Dashboard.module.css";
import PartnerKPICard from "../components/Dashboard/KPICard";
import RecentActivityFeed from "../components/Dashboard/RecentActivityFeed";
import AssetFundingTable from "../components/Dashboard/AssetFundingTable";
import FundingAssetCard from "../components/Dashboard/FundingAssetCard";
import PerformanceCards from "../components/Dashboard/PerformanceCards";
import BusinessVerification from "../components/Dashboard/BusinessVerification";
import NeedsAttentionCard from "../components/Dashboard/NeedsAttentionCard";
import { useCallback, useEffect, useState } from "react";
import {
  getLiveFundingAssets,
  getPartnerInvestmentProducts,
  getPartnerKPI,
} from "@/app/integrations/api/asset";
import { getBusinessProfileStatus } from "@/app/integrations/api/partner";
import { getCurrentUser } from "@/app/integrations/api/auth";
import {
  getMyOrganization,
  type OrganizationRole,
} from "@/app/integrations/api/organization";
import KycAlert from "../components/Dashboard/KycAlert";
import { formatCurrency } from "@/app/integrations/utils/currency";

interface PartnerKpiData {
  totalAssets?: number;
  activeFunding?: number;
  fullyFunded?: number;
  pendingCompliance?: number;
  totalRaised?: number;
  avgROI?: number | string;
}

interface LiveFundingAsset {
  id?: string | number;
  assetId?: string | number;
  productId?: string | null;
  trancheName?: string | null;
  productName?: string | null;
  name?: string;
  assetName?: string;
  target?: number | string;
  targetRaise?: number | string;
  raised?: number | string;
  raisedAmount?: number | string;
  pendingAmount?: number | string;
  stage?: string;
  fundingStatus?: string;
  currency?: string;
}

export default function PartnerDashboardPage() {
  const [kpi, setKpi] = useState<PartnerKpiData | null>(null);
  const [liveAssets, setLiveAssets] = useState<LiveFundingAsset[]>([]);
  const [productMap, setProductMap] = useState<Record<string, string>>({});
  const [businessStatus, setBusinessStatus] = useState<string | null>(null);
  const [orgRole, setOrgRole] = useState<OrganizationRole | null>(null);
  const [orgName, setOrgName] = useState<string | null>(null);
  const [jurisdiction, setJurisdiction] = useState<string>("SA");
  const [currency, setCurrency] = useState<string>("SAR");
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const refreshStatus = useCallback(async (isActive?: () => boolean) => {
    const canUpdate = () => (isActive ? isActive() : true);
    try {
      const [statusRes, userRes, orgRes] = await Promise.all([
        getBusinessProfileStatus().catch(() => null),
        getCurrentUser().catch(() => null),
        getMyOrganization().catch(() => null),
      ]);

      if (!canUpdate()) return;

      if (userRes) {
        setUser(userRes);
      }

      if (orgRes?.currentRole) {
        setOrgRole(orgRes.currentRole);
      }
      if (orgRes?.organization?.legalName) {
        setOrgName(orgRes.organization.legalName);
      }

      const resolvedStatus =
        orgRes?.organization?.verificationStatus ??
        (statusRes as any)?.status ??
        (userRes as any)?.organization?.verificationStatus ??
        "UNVERIFIED";
      setBusinessStatus(resolvedStatus);

      const resolvedCurrency = String(
        orgRes?.organization?.defaultCurrency ||
          (statusRes as any)?.currency ||
          (userRes as any)?.organization?.currency ||
          (userRes as any)?.currency ||
          "SAR",
      );
      const resolvedJurisdiction = String(
        orgRes?.organization?.jurisdiction ||
          (statusRes as any)?.jurisdiction ||
          (userRes as any)?.organization?.jurisdiction ||
          (userRes as any)?.organization?.country ||
          (userRes as any)?.jurisdiction ||
          "SA",
      );

      setCurrency(resolvedCurrency);
      setJurisdiction(resolvedJurisdiction);
    } catch (err) {
      if (!canUpdate()) return;
      console.error("Context Sync Error:", err);
      setBusinessStatus("UNVERIFIED");
    } finally {
      if (canUpdate()) setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void refreshStatus(() => active);
    return () => {
      active = false;
    };
  }, [refreshStatus]);

  useEffect(() => {
    let active = true;
    const fetchDashboardData = async () => {
      setIsLoading(true);
      try {
        const [kpiRes, liveRes, productsRes] = await Promise.all([
          getPartnerKPI().catch(() => null),
          getLiveFundingAssets().catch(() => []),
          getPartnerInvestmentProducts().catch(() => []),
        ]);
        if (!active) return;

        setKpi(kpiRes || null);
        setLiveAssets(Array.isArray(liveRes) ? liveRes : []);

        const products = Array.isArray(productsRes)
          ? productsRes
          : productsRes?.products || productsRes?.data || [];
        const map: Record<string, string> = {};
        for (const p of products) {
          const id = p?.id || p?.productId;
          const label = p?.productName || p?.offeringStructure;
          if (id && label) map[String(id)] = String(label).trim();
        }
        setProductMap(map);
      } catch (err) {
        if (active) console.error("Dashboard Data Fetch Error:", err);
      } finally {
        if (active) setIsLoading(false);
      }
    };
    void fetchDashboardData();
    return () => {
      active = false;
    };
  }, []);

  const normalizedStatus = (businessStatus || "").toUpperCase();
  const isPartnerVerified =
    normalizedStatus === "VERIFIED" || normalizedStatus === "APPROVED";

  return (
    <div className={styles.wrapper}>
      {!loading && user && (
        <KycAlert user={user} onSubmitted={() => refreshStatus()} />
      )}

      {(orgName || orgRole) && (
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 8,
            fontSize: 12,
            opacity: 0.78,
            marginBottom: 8,
          }}
        >
          <span>
            Active Workspace: <strong>{orgName || "Partner Workspace"}</strong>
          </span>
          {orgRole && (
            <span>
              Role: <strong>{orgRole}</strong> &bull; {currency} ({jurisdiction}
              )
            </span>
          )}
        </div>
      )}

      <PerformanceCards currency={currency} />

      <NeedsAttentionCard
        businessStatus={businessStatus}
        pendingComplianceCount={Number(kpi?.pendingCompliance ?? 0)}
        activeAssetsCount={Number(kpi?.totalAssets ?? 0)}
        jurisdiction={jurisdiction}
        currency={currency}
      />

      {/* KPI SECTION */}
      <div className={styles.sectionShell}>
        <span className={styles.sectionHeader}>Portfolio Overview</span>
        <div className={styles.kpiGrid}>
          <PartnerKPICard
            title="Total Assets"
            value={kpi ? String(kpi.totalAssets ?? 0) : "0"}
          />
          <PartnerKPICard
            title="Active Funding"
            value={kpi ? String(kpi.activeFunding ?? 0) : "0"}
          />
          <PartnerKPICard
            title="Fully Funded"
            value={kpi ? String(kpi.fullyFunded ?? 0) : "0"}
          />
          <PartnerKPICard
            title="Pending Compliance"
            value={kpi ? String(kpi.pendingCompliance ?? 0) : "0"}
          />
          <PartnerKPICard
            title="Total Raised"
            value={
              kpi
                ? formatCurrency(kpi.totalRaised ?? 0, currency)
                : formatCurrency(0, currency)
            }
          />
          <PartnerKPICard
            title="Avg ROI"
            value={kpi ? `${kpi.avgROI ?? 0}%` : "0%"}
          />
        </div>
      </div>

      {/* BUSINESS VERIFICATION */}
      {businessStatus !== null && !isPartnerVerified && (
        <div className={styles.sectionShell}>
          <BusinessVerification
            status={businessStatus}
            jurisdiction={jurisdiction}
            onSuccess={() => {
              void refreshStatus();
            }}
          />
        </div>
      )}

      {/* LIVE FUNDING */}
      <div className={styles.sectionShell}>
        <span className={styles.sectionHeader}>
          Live Asset &amp; Tranche Funding
        </span>
        <div className={styles.assetGrid}>
          {liveAssets.length > 0 ? (
            liveAssets.map((asset, index) => {
              const pid = asset.productId ?? null;
              const trancheName =
                asset.trancheName ||
                asset.productName ||
                (pid ? productMap[String(pid)] || null : null);

              return (
                <FundingAssetCard
                  key={asset.id ?? asset.assetId ?? index}
                  name={asset.name || asset.assetName || "Asset"}
                  trancheName={trancheName}
                  productId={pid}
                  target={Number(asset.target ?? asset.targetRaise ?? 0)}
                  raised={Number(asset.raised ?? asset.raisedAmount ?? 0)}
                  pendingAmount={Number(asset.pendingAmount ?? 0)}
                  stage={asset.stage || asset.fundingStatus || "ACTIVE"}
                  currency={asset.currency || currency}
                />
              );
            })
          ) : (
            <div className={styles.noDataMessage}>
              {isLoading
                ? "Loading assets..."
                : "No live funding assets available."}
            </div>
          )}
        </div>
      </div>

      {/* TABLE + ACTIVITY */}
      <div className={styles.sectionShell}>
        <span className={styles.sectionHeader}>Funding Pipeline</span>
        <div className={styles.bottomGrid}>
          <AssetFundingTable currency={currency} />
          <RecentActivityFeed currency={currency} />
        </div>
      </div>
    </div>
  );
}
