"use client";

import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from "react";
import { ethers } from "ethers";
import {
  Loader2,
  X,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Search,
  ArrowUpRight,
  Sparkles,
  Lock,
  Wallet,
  TrendingUp,
  Building2,
  AlertCircle,
} from "lucide-react";
import api from "@/app/integrations/lib/axios";
import { useAppWallet } from "@/app/integrations/context/WalletContext";
import { useAlert } from "@/app/integrations/Alert/AlertContext";
import { resolveRuntimeConfig } from "../../../integrations/lib/runtime-config";
import styles from "./Distributions.module.css";

interface DistributionItem {
  id: string;
  batchId?: string;
  productId?: string | null;
  trancheName?: string | null;
  title: string;
  location: string;
  date: string;
  amount: number;
  currency: string;
  status: "Upcoming" | "Processing" | "Paid" | "Ready";
  distributionMode?: "OFF_CHAIN" | "ON_CHAIN";
  txHash?: string;
  tokenStandard: string;
  yieldRate: string;
  assetType: string;
}

const DEFAULT_RPC_URL =
  process.env.NEXT_PUBLIC_LOCAL_RPC_URL ||
  process.env.NEXT_PUBLIC_RPC_URL ||
  "http://localhost:8545";

const DEFAULT_CHAIN_ID = Number(
  process.env.NEXT_PUBLIC_LOCAL_CHAIN_ID ||
    process.env.NEXT_PUBLIC_TARGET_CHAIN_ID ||
    31337,
);

const DEFAULT_YIELD_NOTARY_ADDRESS =
  process.env.NEXT_PUBLIC_LOCAL_YIELD_NOTARY_ADDRESS ||
  process.env.NEXT_PUBLIC_YIELD_NOTARY_ADDRESS ||
  "0x959922bE3CAee4b8Cd9a407cc3ac1C251C2007B1";

async function getClaimRuntimeConfig(): Promise<{
  rpcUrl: string;
  chainId: number;
  yieldNotaryAddress: string;
}> {
  try {
    const cfg = await resolveRuntimeConfig();
    return {
      rpcUrl: cfg.rpcUrl || DEFAULT_RPC_URL,
      chainId: Number(cfg.chainId || DEFAULT_CHAIN_ID),
      yieldNotaryAddress:
        cfg.contracts?.yieldNotary || DEFAULT_YIELD_NOTARY_ADDRESS,
    };
  } catch {
    return {
      rpcUrl: DEFAULT_RPC_URL,
      chainId: DEFAULT_CHAIN_ID,
      yieldNotaryAddress: DEFAULT_YIELD_NOTARY_ADDRESS,
    };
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

export default function DistributionsPage() {
  const [distributions, setDistributions] = useState<DistributionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTab, setSelectedTab] = useState<"ALL" | "READY" | "PAID">(
    "ALL",
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [distributionMode, setDistributionMode] = useState<
    "OFF_CHAIN" | "ON_CHAIN"
  >("OFF_CHAIN");
  const [isSavingPref, setIsSavingPref] = useState(false);

  const [selectedItem, setSelectedItem] = useState<DistributionItem | null>(
    null,
  );
  const [modalVisible, setModalVisible] = useState(false);
  const [signUrl, setSignUrl] = useState<string | null>(null);
  const [isCheckingClaim, setIsCheckingClaim] = useState(false);

  const activeClaimBatchRef = useRef<string | null>(null);
  const activeClaimItemIdRef = useRef<string | null>(null);
  const signerIframeRef = useRef<HTMLIFrameElement | null>(null);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasLoadedOnceRef = useRef(false);

  const { userWalletAddress } = useAppWallet();
  const { showAlert } = useAlert();

  const fetchDistributions = useCallback(
    async (isActive?: () => boolean, options?: { silent?: boolean }) => {
      const canUpdate = () => (isActive ? isActive() : true);
      const showSpinner = !options?.silent && !hasLoadedOnceRef.current;

      try {
        if (canUpdate() && showSpinner) setLoading(true);
        const res = await api.get("/distributions/my-distributions", {
          withCredentials: true,
        });
        const data = res.data;

        const mapped: DistributionItem[] = (
          Array.isArray(data) ? data : data?.distributions || []
        ).map((item: any) => {
          const assetTitle = item.asset?.title || "Tokenized RWA Asset";
          const rawTranche =
            item.trancheName ||
            item.productName ||
            item.product?.productName ||
            null;

          return {
            id: item.id,
            batchId: item.batchId,
            productId: item.productId || item.product?.id || null,
            trancheName: normalizeTrancheName(assetTitle, rawTranche),
            title: assetTitle,
            location: item.asset?.location || "Verified Location",
            date: new Date(item.period || item.createdAt).toLocaleDateString(
              "en-US",
              {
                month: "short",
                day: "numeric",
                year: "numeric",
              },
            ),
            amount: Number(item.amount || 0),
            currency: "SAR",
            status:
              item.status === "PAID"
                ? "Paid"
                : item.status === "READY"
                  ? "Ready"
                  : "Upcoming",
            distributionMode: item.distributionMode,
            txHash: item.txHash,
            tokenStandard:
              item.product?.tokenStandard ||
              item.asset?.tokenStandard ||
              "ERC-3643 (RWA Token)",
            yieldRate: item.product?.expectedYield
              ? `${item.product.expectedYield}% APY`
              : item.asset?.yieldRate || "8.0% APY",
            assetType: item.asset?.assetType || "Prime Real Estate",
          };
        });

        if (canUpdate()) {
          hasLoadedOnceRef.current = true;
          setDistributions(mapped);
        }
      } catch (err) {
        if (canUpdate()) {
          console.error("Failed to load distributions:", err);
          if (!hasLoadedOnceRef.current) setDistributions([]);
        }
      } finally {
        if (canUpdate()) {
          setLoading(false);
        }
      }
    },
    [],
  );

  const refreshDistributionsWithRetry = useCallback(
    async (isActive?: () => boolean) => {
      await fetchDistributions(isActive, { silent: true });
      if (retryTimerRef.current) {
        clearTimeout(retryTimerRef.current);
      }
      retryTimerRef.current = setTimeout(() => {
        if (isActive && !isActive()) return;
        void fetchDistributions(isActive, { silent: true });
      }, 1200);
    },
    [fetchDistributions],
  );

  useEffect(() => {
    let active = true;
    fetchDistributions(() => active);
    return () => {
      active = false;
      if (retryTimerRef.current) {
        clearTimeout(retryTimerRef.current);
      }
    };
  }, [fetchDistributions]);

  useEffect(() => {
    let active = true;

    const handleMessage = async (event: MessageEvent) => {
      if (!active) return;
      if (event.origin && event.origin !== window.location.origin) {
        return;
      }
      if (
        signerIframeRef.current?.contentWindow &&
        event.source !== signerIframeRef.current.contentWindow
      ) {
        return;
      }

      try {
        let data = event.data;
        if (typeof data === "string") {
          try {
            data = JSON.parse(data);
          } catch {
            return;
          }
        }

        if (!data || typeof data !== "object") return;

        if (
          data.type === "CLAIM_SUCCESS" ||
          data.type === "TX_SUCCESS" ||
          data.type === "SIGN_SUCCESS"
        ) {
          const batchIdToConfirm =
            data.batchId ||
            data.payload?.batchId ||
            activeClaimBatchRef.current ||
            selectedItem?.batchId;
          const claimedItemId =
            activeClaimItemIdRef.current || selectedItem?.id;
          const txHash = data.txHash || data.payload?.txHash;

          activeClaimBatchRef.current = null;
          activeClaimItemIdRef.current = null;

          if (!active) return;
          setSignUrl(null);
          setModalVisible(false);
          setSelectedItem(null);

          // Optimistically mark claimed item/batch as Paid so UI updates immediately
          setDistributions((prev) =>
            prev.map((d) => {
              const matchesBatch =
                batchIdToConfirm && d.batchId === batchIdToConfirm;
              const matchesId = claimedItemId && d.id === claimedItemId;
              return matchesBatch || matchesId
                ? { ...d, status: "Paid", txHash: txHash || d.txHash }
                : d;
            }),
          );

          if (batchIdToConfirm) {
            try {
              await api.post(
                "/distributions/confirm-onchain-claim",
                {
                  batchId: batchIdToConfirm,
                  ...(txHash ? { txHash } : {}),
                },
                { withCredentials: true },
              );
            } catch (confirmErr) {
              console.warn("Confirm on-chain claim notice:", confirmErr);
            }
          }

          if (!active) return;
          showAlert(
            "success",
            "On-chain yield claim & cryptographic signature verified!",
          );
          await refreshDistributionsWithRetry(() => active);
        } else if (data.type === "CLAIM_FAILED" || data.type === "TX_FAILED") {
          activeClaimBatchRef.current = null;
          activeClaimItemIdRef.current = null;
          if (!active) return;
          setSignUrl(null);
          showAlert(
            "error",
            data.error || "Claim transaction failed or was rejected.",
          );
        }
      } catch (err) {
        console.warn("Message parsing notice:", err);
      }
    };

    window.addEventListener("message", handleMessage);
    return () => {
      active = false;
      window.removeEventListener("message", handleMessage);
    };
  }, [
    fetchDistributions,
    refreshDistributionsWithRetry,
    selectedItem?.batchId,
    selectedItem?.id,
    showAlert,
  ]);

  const totalDistributed = useMemo(() => {
    return distributions
      .filter((i) => i.status === "Paid")
      .reduce((acc, curr) => acc + curr.amount, 0);
  }, [distributions]);

  const claimableYield = useMemo(() => {
    return distributions
      .filter((i) => i.status === "Ready")
      .reduce((acc, curr) => acc + curr.amount, 0);
  }, [distributions]);

  const readyToClaimCount = useMemo(() => {
    return distributions.filter((i) => i.status === "Ready").length;
  }, [distributions]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return distributions.filter((item) => {
      const matchesTab =
        selectedTab === "ALL"
          ? true
          : selectedTab === "READY"
            ? item.status === "Ready" || item.status === "Upcoming"
            : item.status === "Paid";

      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q) ||
        (item.trancheName && item.trancheName.toLowerCase().includes(q)) ||
        (item.batchId && item.batchId.toLowerCase().includes(q));

      return matchesTab && matchesQuery;
    });
  }, [selectedTab, searchQuery, distributions]);

  const handleModeChange = async (newMode: "OFF_CHAIN" | "ON_CHAIN") => {
    if (isSavingPref) return;
    setIsSavingPref(true);
    try {
      await api.patch(
        "/investors/profile",
        { distributionMode: newMode },
        { withCredentials: true },
      );
      setDistributionMode(newMode);
      showAlert("success", "Yield routing preference updated successfully.");
    } catch (err: any) {
      showAlert(
        "error",
        err?.response?.data?.message || "Failed to update routing preference.",
      );
    } finally {
      setIsSavingPref(false);
    }
  };

  const handleOpenClaim = async (item: DistributionItem) => {
    if (isCheckingClaim) return;
    if (!item.batchId) {
      showAlert("error", "Missing Batch ID for this distribution.");
      return;
    }

    try {
      setIsCheckingClaim(true);
      const { rpcUrl, chainId, yieldNotaryAddress } =
        await getClaimRuntimeConfig();

      const proofRes = await api.get(
        `/distributions/proof/${encodeURIComponent(item.batchId)}`,
        { withCredentials: true },
      );
      const proofPayload = proofRes.data;

      const provider = new ethers.JsonRpcProvider(rpcUrl);
      const notaryContract = new ethers.Contract(
        yieldNotaryAddress,
        [
          "function isClaimed(bytes32 _batchId, address _account) view returns (bool)",
        ],
        provider,
      );

      const cleanBatchIdStr = String(proofPayload.batchId).trim();
      const encodedBatchId =
        cleanBatchIdStr.startsWith("0x") && cleanBatchIdStr.length === 66
          ? cleanBatchIdStr
          : ethers.id(cleanBatchIdStr);

      const targetAccount = ethers.getAddress(
        String(proofPayload.account).trim(),
      );

      let alreadyClaimed = false;
      try {
        alreadyClaimed = await notaryContract.isClaimed(
          encodedBatchId,
          targetAccount,
        );
      } catch (checkErr) {
        console.warn("isClaimed check skipped:", checkErr);
      }

      if (alreadyClaimed || proofPayload.status === "PAID") {
        showAlert(
          "info",
          "Yield for this distribution has already been claimed.",
        );
        await fetchDistributions(undefined, { silent: true });
        return;
      }

      const iface = new ethers.Interface([
        "function claimYield(bytes32 _batchId, address _account, uint256 _amount, bytes32[] calldata _merkleProof)",
      ]);

      const targetAmountWei = String(proofPayload.amount).trim();
      const targetProof = Array.isArray(proofPayload.proof)
        ? proofPayload.proof
        : [];

      const callData = iface.encodeFunctionData("claimYield", [
        encodedBatchId,
        targetAccount,
        targetAmountWei,
        targetProof,
      ]);

      const txPayload = {
        to: yieldNotaryAddress,
        data: callData,
        value: "0x0",
        chainId,
      };

      const tokenRes = await api.get("/auth/privy-token", {
        withCredentials: true,
      });
      const token = tokenRes.data?.privyCustomToken || tokenRes.data?.token;

      if (!token)
        throw new Error("Failed to authenticate secure signing session.");

      const encodedPayload = encodeURIComponent(JSON.stringify({ txPayload }));
      let url =
        `/auth/sign` +
        `?batchId=${encodeURIComponent(item.batchId)}` +
        `&payload=${encodedPayload}` +
        `&contractAddress=${encodeURIComponent(yieldNotaryAddress)}` +
        `&autoAuth=true`;

      if (item.productId) {
        url += `&productId=${encodeURIComponent(item.productId)}`;
      }
      if (userWalletAddress) {
        url += `&walletAddress=${encodeURIComponent(userWalletAddress)}`;
      }
      if (token) {
        url += `&token=${encodeURIComponent(token)}`;
      }

      activeClaimBatchRef.current = item.batchId;
      activeClaimItemIdRef.current = item.id;
      setModalVisible(false);
      setSignUrl(url);
    } catch (err: any) {
      showAlert(
        "error",
        err?.response?.data?.message ||
          err?.message ||
          "Proof verification error.",
      );
    } finally {
      setIsCheckingClaim(false);
    }
  };

  return (
    <div className={styles.pageContainer}>
      <header className={styles.header}>
        <div className={styles.headerTitleArea}>
          <div className={styles.breadcrumb}>
            <span>Remzik Protocol</span>
            <span className={styles.dot}>•</span>
            <span className={styles.activeBreadcrumb}>
              Yield Clearing House
            </span>
          </div>
          <h1>
            Yield <span className={styles.goldText}>Distributions</span>
          </h1>
          <p>
            Institutional-grade automated dividend engine &amp; on-chain Merkle
            proof claim engine.
          </p>
        </div>

        <div className={styles.networkBadge}>
          <div className={styles.livePulse} />
          <span>Remzik Notary Active</span>
        </div>
      </header>

      <section className={styles.metricsGrid}>
        <div className={styles.metricCard}>
          <div className={styles.metricHeader}>
            <span className={styles.metricLabel}>Total Settled Yield</span>
            <div className={styles.metricIconBox}>
              <TrendingUp size={16} className={styles.goldIcon} />
            </div>
          </div>
          <div className={styles.metricValue}>
            SAR{" "}
            {totalDistributed.toLocaleString(undefined, {
              minimumFractionDigits: 2,
            })}
          </div>
          <div className={styles.metricSubtext}>Verified on Remzik Ledger</div>
        </div>

        <div className={`${styles.metricCard} ${styles.highlightMetric}`}>
          <div className={styles.metricHeader}>
            <span className={styles.metricLabel}>Available to Claim</span>
            <div className={styles.metricIconBoxGreen}>
              <Sparkles size={16} />
            </div>
          </div>
          <div className={styles.metricValueGreen}>
            SAR{" "}
            {claimableYield.toLocaleString(undefined, {
              minimumFractionDigits: 2,
            })}
          </div>
          <div className={styles.metricSubtextGreen}>
            {readyToClaimCount} Dividend{" "}
            {readyToClaimCount === 1 ? "batch" : "batches"} pending release
          </div>
        </div>

        <div className={styles.metricCard}>
          <div className={styles.metricHeader}>
            <span className={styles.metricLabel}>Yield Settlement Routing</span>
            <div className={styles.metricIconBox}>
              <Wallet size={16} className={styles.goldIcon} />
            </div>
          </div>
          <div className={styles.modeToggleContainer}>
            <button
              className={
                distributionMode === "OFF_CHAIN"
                  ? styles.modeActive
                  : styles.modeBtn
              }
              onClick={() => handleModeChange("OFF_CHAIN")}
              disabled={isSavingPref}
            >
              Managed Vault
            </button>
            <button
              className={
                distributionMode === "ON_CHAIN"
                  ? styles.modeActive
                  : styles.modeBtn
              }
              onClick={() => handleModeChange("ON_CHAIN")}
              disabled={isSavingPref}
            >
              On-Chain Direct
            </button>
          </div>
        </div>
      </section>

      <section className={styles.toolbar}>
        <div className={styles.searchBox}>
          <Search size={16} className={styles.searchIcon} />
          <input
            type="text"
            placeholder="Filter by asset, tranche, location, or batch ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className={styles.clearSearch}
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className={styles.filterTabs}>
          <button
            className={selectedTab === "ALL" ? styles.tabActive : styles.tabBtn}
            onClick={() => setSelectedTab("ALL")}
          >
            All Batches
          </button>
          <button
            className={
              selectedTab === "READY" ? styles.tabActive : styles.tabBtn
            }
            onClick={() => setSelectedTab("READY")}
          >
            Ready / Pending ({readyToClaimCount})
          </button>
          <button
            className={
              selectedTab === "PAID" ? styles.tabActive : styles.tabBtn
            }
            onClick={() => setSelectedTab("PAID")}
          >
            Claimed
          </button>
        </div>
      </section>

      <section className={styles.feedSection}>
        {loading ? (
          <div className={styles.loadingFeed}>
            <Loader2
              size={28}
              className="animate-spin"
              style={{ color: "#d4af37" }}
            />
            <span>Synchronizing cryptographic proofs...</span>
          </div>
        ) : filteredItems.length > 0 ? (
          <div className={styles.cardsGrid}>
            {filteredItems.map((item) => {
              const isReady = item.status === "Ready";
              const isPaid = item.status === "Paid";

              return (
                <div
                  key={`${item.id}-${item.productId || "base"}`}
                  className={`${styles.distCard} ${isReady ? styles.readyCardBorder : ""}`}
                >
                  <div className={styles.cardHeaderRow}>
                    <div className={styles.assetBadge}>
                      <Building2 size={13} />
                      <span>{item.assetType}</span>
                    </div>

                    <div
                      className={`${styles.statusPill} ${
                        isPaid
                          ? styles.statusPaid
                          : isReady
                            ? styles.statusReady
                            : styles.statusUpcoming
                      }`}
                    >
                      {isPaid ? (
                        <>
                          <CheckCircle2 size={12} /> Claimed
                        </>
                      ) : isReady ? (
                        <>
                          <Sparkles size={12} /> Ready to Claim
                        </>
                      ) : (
                        <>
                          <Clock size={12} /> Upcoming
                        </>
                      )}
                    </div>
                  </div>

                  <div className={styles.cardBody}>
                    <h3>{item.title}</h3>
                    {item.trancheName && (
                      <div
                        style={{
                          fontSize: "0.75rem",
                          fontWeight: 700,
                          color: "#059669",
                          marginTop: "2px",
                        }}
                      >
                        Tranche: {item.trancheName}
                      </div>
                    )}
                    <p className={styles.locationText}>{item.location}</p>

                    <div className={styles.financialBlock}>
                      <div className={styles.finStat}>
                        <span className={styles.finLabel}>Dividend Amount</span>
                        <span className={styles.finValue}>
                          SAR{" "}
                          {item.amount.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                          })}
                        </span>
                      </div>
                      <div className={styles.finStat}>
                        <span className={styles.finLabel}>APY Yield Rate</span>
                        <span className={styles.finValueGold}>
                          {item.yieldRate}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className={styles.cardFooterRow}>
                    <span className={styles.dateMeta}>
                      Settled: {item.date}
                    </span>
                    <button
                      className={
                        isReady ? styles.claimCtaBtn : styles.detailsBtn
                      }
                      onClick={() => {
                        setSelectedItem(item);
                        setModalVisible(true);
                      }}
                    >
                      {isReady ? (
                        <>
                          Check Yield <ArrowUpRight size={14} />
                        </>
                      ) : (
                        "View Proof"
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className={styles.emptyFeed}>
            <AlertCircle size={32} style={{ color: "#64748b" }} />
            <h4>No distributions found</h4>
            <p>No dividend records match your selected filter criteria.</p>
          </div>
        )}
      </section>

      {modalVisible && selectedItem && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalPanel}>
            <div className={styles.modalHeader}>
              <div className={styles.modalHeaderTitle}>
                <ShieldCheck size={18} className={styles.goldIcon} />
                <span>Yield Notary Certificate</span>
              </div>
              <button
                onClick={() => setModalVisible(false)}
                className={styles.modalCloseBtn}
              >
                <X size={16} />
              </button>
            </div>

            <div className={styles.receiptBody}>
              <div className={styles.receiptMainAmount}>
                <span>Dividend Allocation</span>
                <h2>
                  SAR{" "}
                  {selectedItem.amount.toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                  })}
                </h2>
              </div>

              <div className={styles.receiptDetailsTable}>
                <div className={styles.receiptRow}>
                  <span>Asset Title</span>
                  <strong>{selectedItem.title}</strong>
                </div>
                {selectedItem.trancheName && (
                  <div className={styles.receiptRow}>
                    <span>Tranche</span>
                    <strong>{selectedItem.trancheName}</strong>
                  </div>
                )}
                <div className={styles.receiptRow}>
                  <span>Yield Rate</span>
                  <strong style={{ color: "#d4af37" }}>
                    {selectedItem.yieldRate}
                  </strong>
                </div>
                <div className={styles.receiptRow}>
                  <span>Token Standard</span>
                  <strong>{selectedItem.tokenStandard}</strong>
                </div>
                <div className={styles.receiptRow}>
                  <span>Batch Identifier</span>
                  <code className={styles.batchCode}>
                    {selectedItem.batchId
                      ? `${selectedItem.batchId.slice(0, 10)}...${selectedItem.batchId.slice(-8)}`
                      : "Standard Release"}
                  </code>
                </div>
              </div>

              <div className={styles.proofNotice}>
                <Lock size={14} />
                <span>
                  Yield claims use Merkle tree cryptographic zero-knowledge
                  verification against the Remzik Yield Notary contract.
                </span>
              </div>
            </div>

            <div className={styles.modalFooter}>
              {selectedItem.status === "Paid" ? (
                <div className={styles.settledBadgeLarge}>
                  <CheckCircle2 size={16} /> Settled On-Chain
                </div>
              ) : (
                <button
                  onClick={() => handleOpenClaim(selectedItem)}
                  disabled={isCheckingClaim}
                  className={styles.modalClaimCta}
                >
                  {isCheckingClaim ? (
                    <>
                      <Loader2 size={16} className="animate-spin" /> Verifying
                      Proof...
                    </>
                  ) : (
                    <>
                      <ShieldCheck size={16} /> Execute On-Chain Claim
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {signUrl && (
        <div className={styles.enclaveOverlay}>
          <div className={styles.enclavePanel}>
            <div className={styles.enclaveHeader}>
              <div className={styles.enclaveTitle}>
                <span className={styles.enclaveDot} />
                <span>SECURE CLAIM SIGNER</span>
              </div>
              <button
                onClick={() => {
                  activeClaimBatchRef.current = null;
                  activeClaimItemIdRef.current = null;
                  setSignUrl(null);
                }}
                className={styles.enclaveCloseBtn}
              >
                <X size={14} /> Close
              </button>
            </div>

            <iframe
              ref={signerIframeRef}
              src={signUrl}
              className={styles.enclaveFrame}
              title="Yield Distribution Claim Signer"
            />
          </div>
        </div>
      )}
    </div>
  );
}
