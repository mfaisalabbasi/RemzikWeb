"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import styles from "./styles/Distribution.module.css";
import DistributionFilter, { TrancheOption } from "./DistributionFilter";
import DistributionCard from "./DistributionCard";
import {
  getPartnerDistribution,
  submitAssetIncome,
  triggerDistributionFromIncome,
} from "@/app/integrations/api/asset";
import {
  getMyOrganization,
  type OrganizationRole,
} from "@/app/integrations/api/organization";
import { useAlert } from "@/app/integrations/Alert/AlertContext";
import { formatCurrency } from "@/app/integrations/utils/currency";
import { ArrowRight, X, ShieldCheck, Landmark } from "lucide-react";

const DISTRIBUTION_WRITER_ROLES: OrganizationRole[] = ["ORG_ADMIN", "FINANCE"];

interface SelectedDistributionTarget {
  id: string;
  name: string;
  productId?: string | null;
  trancheName?: string | null;
  currency?: string;
}

function getDefaultPeriodLabel(): string {
  return new Date().toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
}

function flattenDistributionItems(rawItems: any[]): any[] {
  if (!Array.isArray(rawItems)) return [];

  const expanded: any[] = [];

  for (const item of rawItems) {
    const tranches =
      item?.products || item?.tranches || item?.investmentProducts || null;

    if (Array.isArray(tranches) && tranches.length > 0) {
      for (const tranche of tranches) {
        expanded.push({
          ...item,
          productId: tranche.id ?? item.productId ?? null,
          productName:
            tranche.productName ?? tranche.name ?? item.productName ?? null,
          trancheName:
            tranche.productName ?? tranche.name ?? item.trancheName ?? null,
          currency: tranche.currency ?? item.currency ?? "SAR",
          totalRaised:
            tranche.funded !== undefined && tranche.funded !== null
              ? Number(tranche.funded)
              : Number(item.totalRaised || 0),
          investors:
            tranche.investors !== undefined && tranche.investors !== null
              ? Number(tranche.investors)
              : Number(item.investors || 0),
          stage: tranche.offeringStatus || tranche.stage || item.stage,
        });
      }
    } else {
      expanded.push({
        ...item,
        currency: item?.currency || "SAR",
      });
    }
  }

  return expanded;
}

export default function PartnerDistributionPage() {
  const [distributions, setDistributions] = useState<any[]>([]);
  const [orgRole, setOrgRole] = useState<OrganizationRole | null>(null);
  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState("");
  const [trancheFilter, setTrancheFilter] = useState("");
  const [selectedAsset, setSelectedAsset] =
    useState<SelectedDistributionTarget | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [report, setReport] = useState({
    grossAmount: "",
    expenses: "",
    period: getDefaultPeriodLabel(),
  });

  const { showAlert } = useAlert();
  const activeRef = useRef(true);

  useEffect(() => {
    activeRef.current = true;
    return () => {
      activeRef.current = false;
    };
  }, []);

  const canDistribute = Boolean(
    orgRole && DISTRIBUTION_WRITER_ROLES.includes(orgRole),
  );

  const fetchData = useCallback(
    async (isActive?: () => boolean) => {
      const canUpdate = () => (isActive ? isActive() : activeRef.current);
      try {
        const res = await getPartnerDistribution();
        if (!canUpdate()) return;
        setDistributions(flattenDistributionItems(res || []));
      } catch (err) {
        if (!canUpdate()) return;
        console.error(err);
        showAlert("error", "Unable to load partner distributions.");
      }
    },
    [showAlert],
  );

  useEffect(() => {
    let active = true;
    void fetchData(() => active);
    return () => {
      active = false;
    };
  }, [fetchData]);

  useEffect(() => {
    let active = true;
    getMyOrganization()
      .then((orgRes) => {
        if (active && orgRes?.currentRole) {
          setOrgRole(orgRes.currentRole);
        }
      })
      .catch(() => {
        if (active) {
          setOrgRole(null);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const trancheOptions: TrancheOption[] = useMemo(() => {
    const seen = new Map<string, string>();
    for (const d of distributions) {
      const label = (d.trancheName || d.productName || "").trim();
      if (!label) continue;
      const key = d.productId ? String(d.productId) : label.toLowerCase();
      if (!seen.has(key)) {
        seen.set(key, label);
      }
    }
    return Array.from(seen.entries()).map(([value, label]) => ({
      value,
      label,
    }));
  }, [distributions]);

  const activeCurrency =
    selectedAsset?.currency || distributions[0]?.currency || "SAR";
  const gross = Math.max(0, parseFloat(report.grossAmount) || 0);
  const exp = Math.max(0, parseFloat(report.expenses) || 0);
  const netProfit = gross - exp;
  const platformFee = netProfit > 0 ? netProfit * 0.01 : 0;
  const finalPayout = netProfit > 0 ? netProfit - platformFee : 0;

  const pendingPayoutsTotal = useMemo(() => {
    return distributions.reduce((sum, d) => {
      const pending = Number(
        d?.pendingPayout ?? d?.pendingAmount ?? d?.pendingDistribution ?? 0,
      );
      return sum + (Number.isFinite(pending) && pending > 0 ? pending : 0);
    }, 0);
  }, [distributions]);

  const handleProcessDistribution = async () => {
    if (isLoading || !selectedAsset) return;

    if (!canDistribute) {
      showAlert(
        "error",
        "Only ORG_ADMIN or FINANCE members can submit income reports or trigger distributions.",
      );
      return;
    }

    if (gross <= 0) {
      showAlert("error", "Gross operating income must be greater than zero.");
      return;
    }

    if (exp > gross) {
      showAlert(
        "error",
        "Deductible expenses cannot exceed gross operating income.",
      );
      return;
    }

    if (netProfit <= 0) {
      showAlert("error", "Net accounting profit must be greater than zero.");
      return;
    }

    setIsLoading(true);
    try {
      const incomeRecord = await submitAssetIncome({
        assetId: selectedAsset.id,
        ...(selectedAsset.productId
          ? { productId: selectedAsset.productId }
          : {}),
        grossAmount: gross,
        expenses: exp,
        period: report.period.trim() || getDefaultPeriodLabel(),
      });

      const incomeId = incomeRecord?.id || incomeRecord?.data?.id;

      if (!incomeId) {
        throw new Error(
          "Unable to read ID from registered income payload report.",
        );
      }

      await triggerDistributionFromIncome(
        incomeId,
        selectedAsset.productId || undefined,
      );

      if (!activeRef.current) return;

      showAlert(
        "success",
        `${formatCurrency(finalPayout, activeCurrency)} queued for distribution${
          selectedAsset.trancheName ? ` (${selectedAsset.trancheName})` : ""
        }.`,
      );
      setSelectedAsset(null);
      setReport({
        grossAmount: "",
        expenses: "",
        period: getDefaultPeriodLabel(),
      });
      await fetchData(() => activeRef.current);
    } catch (err: any) {
      if (!activeRef.current) return;
      console.error("🔥 Distribution Pipeline Crash Error Context:", err);

      const backendMessage =
        err?.response?.data?.message || err.message || "Execution failed";
      showAlert(
        "error",
        typeof backendMessage === "object" ? backendMessage[0] : backendMessage,
      );
    } finally {
      if (activeRef.current) {
        setIsLoading(false);
      }
    }
  };

  const filteredDistributions = distributions.filter((d) => {
    const q = search.toLowerCase();
    const matchesSearch =
      !q ||
      d.asset?.toLowerCase().includes(q) ||
      d.productName?.toLowerCase().includes(q) ||
      d.trancheName?.toLowerCase().includes(q);
    const matchesStage = stageFilter ? d.stage === stageFilter : true;
    const rowTrancheKey = d.productId
      ? String(d.productId)
      : String(d.trancheName || d.productName || "").toLowerCase();
    const matchesTranche = trancheFilter
      ? rowTrancheKey === trancheFilter
      : true;
    return matchesSearch && matchesStage && matchesTranche;
  });

  return (
    <div className={styles.mainContainer}>
      <div className={styles.contentWrapper}>
        <header className={styles.topHeader}>
          <div>
            <div className={styles.breadcrumb}>
              Remzik Protocol / Partner Portal
              {orgRole ? ` • ${orgRole}` : ""}
            </div>
            <h1 className={styles.titleMain}>
              Capital <span style={{ color: "#059669" }}>Distribution</span>
            </h1>
            <p className={styles.titleSub}>
              Institutional Yield Management &amp; Settlement Terminal
            </p>
          </div>
          <div className={styles.statCards}>
            <div className={styles.miniStat}>
              <span className={styles.statLabel}>Pending Payouts</span>
              <span className={styles.statValue}>
                {formatCurrency(pendingPayoutsTotal, activeCurrency)}
              </span>
            </div>
          </div>
        </header>

        <div className={styles.actionRow}>
          <DistributionFilter
            search={search}
            onSearchChange={setSearch}
            stageFilter={stageFilter}
            onStageChange={setStageFilter}
            trancheFilter={trancheFilter}
            onTrancheChange={setTrancheFilter}
            trancheOptions={trancheOptions}
          />
        </div>

        <section className={styles.gridSection}>
          <div className={styles.distributionGrid}>
            {filteredDistributions.map((d, idx) => (
              <DistributionCard
                key={`${d.id}-${d.productId || "base"}-${idx}`}
                {...d}
                canDistribute={canDistribute}
                onDistribute={
                  canDistribute
                    ? (
                        assetId,
                        assetName,
                        productId,
                        trancheName,
                        currency,
                      ) => {
                        setReport((prev) => ({
                          ...prev,
                          grossAmount: "",
                          expenses: "",
                        }));
                        setSelectedAsset({
                          id: assetId,
                          name: assetName,
                          productId,
                          trancheName,
                          currency,
                        });
                      }
                    : () => {
                        showAlert(
                          "error",
                          "Only ORG_ADMIN or FINANCE members can trigger distributions.",
                        );
                      }
                }
              />
            ))}
          </div>
        </section>
      </div>

      {selectedAsset && canDistribute && (
        <div className={styles.modalOverlay}>
          <div className={styles.fintechModal}>
            <div className={styles.modalSidebar}>
              <div className={styles.sidebarIcon}>
                <Landmark size={26} color="#059669" />
              </div>
              <div className={styles.sidebarSteps}>
                <div className={styles.stepActive}>01. Report Income</div>
                <div className={styles.stepLine} />
                <div className={styles.stepPending}>02. Batch Settlement</div>
              </div>
            </div>

            <div className={styles.modalMain}>
              <button
                className={styles.closeBtn}
                onClick={() => setSelectedAsset(null)}
              >
                <X size={18} />
              </button>

              <div className={styles.modalContent}>
                <h2 className={styles.modalTitle}>Revenue Settlement</h2>
                <p className={styles.modalSubtitle}>
                  Registering operating yield for{" "}
                  <strong>{selectedAsset.name}</strong>
                  {selectedAsset.trancheName ? (
                    <>
                      {" "}
                      — <strong>{selectedAsset.trancheName}</strong>
                    </>
                  ) : null}
                </p>

                <div className={styles.inputStack}>
                  <div className={styles.finInputGroup}>
                    <label>Gross Operating Income</label>
                    <div className={styles.inputBox}>
                      <span className={styles.unit}>{activeCurrency}</span>
                      <input
                        type="number"
                        min="0"
                        value={report.grossAmount}
                        placeholder="0.00"
                        onChange={(e) =>
                          setReport({ ...report, grossAmount: e.target.value })
                        }
                      />
                    </div>
                  </div>

                  <div className={styles.finInputGroup}>
                    <label>Total Deductible Expenses</label>
                    <div className={styles.inputBox}>
                      <span className={styles.unit}>{activeCurrency}</span>
                      <input
                        type="number"
                        min="0"
                        value={report.expenses}
                        placeholder="0.00"
                        onChange={(e) =>
                          setReport({ ...report, expenses: e.target.value })
                        }
                      />
                    </div>
                  </div>
                </div>

                <div className={styles.ledgerCard}>
                  <div className={styles.ledgerRow}>
                    <span>Accounting Profit</span>
                    <span className={styles.monoValue}>
                      +{" "}
                      {netProfit.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                      })}
                    </span>
                  </div>
                  <div className={styles.ledgerRow}>
                    <span>Remzik Ecosystem Fee (1%)</span>
                    <span className={styles.feeValue}>
                      -{" "}
                      {platformFee.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                      })}
                    </span>
                  </div>
                  <div className={styles.ledgerDivider} />
                  <div className={styles.ledgerTotal}>
                    <span>Net Investor Payout</span>
                    <span className={styles.payoutValue}>
                      {formatCurrency(finalPayout, activeCurrency)}
                    </span>
                  </div>
                </div>

                <button
                  className={styles.executeBtn}
                  disabled={isLoading || netProfit <= 0}
                  onClick={handleProcessDistribution}
                >
                  {isLoading
                    ? "Validating Ledger..."
                    : "Authorize Distribution Batch"}
                  <ArrowRight size={18} />
                </button>

                <div className={styles.complianceNote}>
                  <ShieldCheck size={14} />
                  <span>
                    Transactions are audited and recorded on the immutable
                    ledger.
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
