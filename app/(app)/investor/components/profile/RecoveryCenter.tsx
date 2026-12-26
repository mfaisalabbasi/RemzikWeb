"use client";

import { useEffect, useState, useCallback } from "react";
import { AlertTriangle, X, ExternalLink } from "lucide-react";
import styles from "./RecoveryModule.module.css";
import RecoveryVerificationWizard from "./RecoveryVerificationWizard";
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

export interface RecoveryRequest {
  id: string;
  status:
    | "PENDING_DOCUMENTS"
    | "UNDER_REVIEW"
    | "APPROVED"
    | "PROCESSING_BLOCKCHAIN"
    | "COMPLETED"
    | "REJECTED";
  createdAt: string;
  referenceNumber: string;
  oldWallet: string;
  newWallet?: string;
  reason?: string;
}

export interface ActiveSecondaryListing {
  listingId: string;
  tokenAddress?: string | null;
  symbol?: string | null;
  amountRaw?: string | null;
  onChainAmountRaw?: string | null;
  pricePerUnitRaw?: string | null;
  active?: boolean;
  status?: string | null;
}

const INACTIVE_STATUSES = new Set([
  "CANCELLED",
  "CANCELED",
  "FILLED",
  "SOLD",
  "COMPLETED",
  "EXPIRED",
  "INACTIVE",
  "CLOSED",
]);

const ACTIVE_STATUSES = new Set([
  "ACTIVE",
  "OPEN",
  "LISTED",
  "CONFIRMED",
  "AVAILABLE",
]);

function extractListingsArray(raw: any): any[] {
  if (Array.isArray(raw)) return raw;
  if (Array.isArray(raw?.items)) return raw.items;
  if (Array.isArray(raw?.listings)) return raw.listings;
  if (Array.isArray(raw?.data)) return raw.data;
  if (Array.isArray(raw?.data?.items)) return raw.data.items;
  if (Array.isArray(raw?.data?.listings)) return raw.data.listings;
  if (Array.isArray(raw?.details?.listings)) return raw.details.listings;
  return [];
}

function extractActiveListings(
  raw: any,
  wallet?: string,
): ActiveSecondaryListing[] {
  const list = extractListingsArray(raw);
  const targetWallet = (wallet || "").trim().toLowerCase();

  return list
    .filter((item) => {
      const status = String(item?.status || "")
        .trim()
        .toUpperCase();
      if (INACTIVE_STATUSES.has(status)) return false;

      const isActive =
        item?.active === true ||
        item?.isActive === true ||
        ACTIVE_STATUSES.has(status);
      if (!isActive) return false;

      if (!targetWallet) return true;
      const seller = String(
        item?.seller ||
          item?.sellerAddress ||
          item?.sellerWallet ||
          item?.ownerAddress ||
          item?.walletAddress ||
          "",
      )
        .trim()
        .toLowerCase();
      return !seller || seller === targetWallet;
    })
    .map((item) => ({
      listingId: String(item?.listingId ?? item?.id ?? ""),
      tokenAddress: item?.tokenAddress ?? item?.assetAddress ?? null,
      symbol: item?.symbol ?? item?.assetSymbol ?? null,
      amountRaw: item?.amountRaw ?? item?.remainingUnits ?? item?.units ?? null,
      onChainAmountRaw: item?.onChainAmountRaw ?? null,
      pricePerUnitRaw: item?.pricePerUnitRaw ?? item?.pricePerUnit ?? null,
      active: true,
      status: item?.status ?? "ACTIVE",
    }));
}

function extractErrorCode(data: any): string {
  return String(
    data?.code || data?.error?.code || data?.details?.code || "",
  ).toUpperCase();
}

export default function RecoveryCenter() {
  const [request, setRequest] = useState<RecoveryRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [isInitializing, setIsInitializing] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [successScreen, setSuccessScreen] = useState(false);

  // Secondary marketplace blocker popup state
  const [showListingsBlocker, setShowListingsBlocker] = useState(false);
  const [blockingListings, setBlockingListings] = useState<
    ActiveSecondaryListing[]
  >([]);
  const [blockerWallet, setBlockerWallet] = useState<string>("");

  const fetchStatus = useCallback(async (isActive?: () => boolean) => {
    const canUpdate = () => (isActive ? isActive() : true);
    try {
      if (canUpdate()) setErrorMsg(null);
      const apiUrl = await getApiUrl();
      const res = await fetch(`${apiUrl}/recovery/status`, {
        credentials: "include",
      });
      if (!res.ok) {
        throw new Error(`Failed to load recovery status (${res.status})`);
      }
      const data = await res.json();
      const activeRequest =
        data?.request || (Array.isArray(data) ? data[0] : null);
      if (canUpdate()) setRequest(activeRequest);
    } catch (err: any) {
      if (canUpdate()) {
        console.error("Failed to load recovery status", err);
        setErrorMsg(err?.message || "Unable to load recovery status.");
      }
    } finally {
      if (canUpdate()) setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchStatus(() => active);
    return () => {
      active = false;
    };
  }, [fetchStatus]);

  const checkActiveSecondaryListings = async (
    apiUrl: string,
    wallet?: string,
  ): Promise<ActiveSecondaryListing[]> => {
    const endpoints = [
      `${apiUrl}/secondary-market/listings/my-listings`,
      wallet
        ? `${apiUrl}/marketplace/listings?seller=${encodeURIComponent(wallet)}&active=true`
        : `${apiUrl}/marketplace/listings?mine=true&active=true`,
    ];

    for (const url of endpoints) {
      try {
        const res = await fetch(url, { credentials: "include" });
        if (!res.ok) continue;
        const json = await res.json();
        const active = extractActiveListings(json, wallet);
        if (active.length > 0) return active;
      } catch {
        // try next endpoint
      }
    }

    return [];
  };

  const handleOpenConfirmModal = async () => {
    const wallet = request?.oldWallet || "";
    setBlockerWallet(wallet);

    try {
      const apiUrl = await getApiUrl();
      const activeListings = await checkActiveSecondaryListings(apiUrl, wallet);
      if (activeListings.length > 0) {
        setBlockingListings(activeListings);
        setShowListingsBlocker(true);
        return;
      }
    } catch {
      // ignore pre-flight check failure; backend will also enforce
    }

    setShowConfirmModal(true);
  };

  const handleStartRecovery = async () => {
    try {
      setIsInitializing(true);
      const apiUrl = await getApiUrl();

      const wallet = request?.oldWallet || "";
      const activeListings = await checkActiveSecondaryListings(apiUrl, wallet);
      if (activeListings.length > 0) {
        setBlockerWallet(wallet);
        setBlockingListings(activeListings);
        setShowConfirmModal(false);
        setShowListingsBlocker(true);
        return;
      }

      const res = await fetch(`${apiUrl}/recovery/request`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reason: "Loss of device/privy access",
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        const backendListings = extractActiveListings(
          data?.details ?? data,
          wallet,
        );
        const errorCode = extractErrorCode(data);
        if (
          errorCode === "ACTIVE_SECONDARY_LISTINGS_EXIST" ||
          backendListings.length > 0
        ) {
          setBlockerWallet(wallet);
          setBlockingListings(backendListings);
          setShowConfirmModal(false);
          setShowListingsBlocker(true);
          return;
        }
        throw new Error(
          data?.message ||
            data?.error?.message ||
            "Failed to initialize recovery request",
        );
      }

      const createdRequest = data.request || data;
      setRequest(createdRequest);
      setShowConfirmModal(false);
      setIsVerifying(true);
    } catch (err: any) {
      alert(err.message || "Initialization error");
    } finally {
      setIsInitializing(false);
    }
  };

  if (loading) {
    return (
      <div className={styles.loadingState}>
        <span>Loading Recovery Center...</span>
      </div>
    );
  }

  if (isVerifying && request) {
    return (
      <RecoveryVerificationWizard
        requestId={request.id}
        onComplete={() => {
          setIsVerifying(false);
          setSuccessScreen(true);
          fetchStatus();
        }}
        onCancel={() => setIsVerifying(false)}
      />
    );
  }

  if (successScreen && request) {
    return (
      <div className={styles.container}>
        <div className={styles.successCard}>
          <div className={styles.successIcon}>✓</div>
          <h3>Recovery Package Submitted</h3>
          <p className={styles.subtext}>
            Your identity verification package has been securely transmitted for
            compliance review.
          </p>

          <div className={styles.successMeta}>
            <div>
              <span>Status:</span>
              <strong style={{ color: "#f59e0b" }}>UNDER REVIEW</strong>
            </div>
            <div>
              <span>Est. Review Time:</span>
              <strong>1–3 business days</strong>
            </div>
            <div>
              <span>Reference Number:</span>
              <strong className={styles.mono}>
                {request.referenceNumber || `#REC-${request.id.slice(0, 8)}`}
              </strong>
            </div>
          </div>

          <button
            className={styles.primaryButton}
            onClick={() => {
              setSuccessScreen(false);
              fetchStatus();
            }}
          >
            Go to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      {errorMsg && (
        <div
          style={{
            marginBottom: "0.75rem",
            padding: "0.75rem 1rem",
            borderRadius: "8px",
            background: "rgba(239, 68, 68, 0.12)",
            color: "#fca5a5",
            fontSize: "0.85rem",
          }}
        >
          {errorMsg}
        </div>
      )}

      {!request ? (
        <div className={styles.idleCard}>
          <div className={styles.shieldIcon}>🛡️</div>
          <h3>Wallet Recovery Center</h3>
          <p>
            If you have permanently lost access to your embedded wallet,
            initiate a secure, compliance-backed recovery workflow to reinstate
            your asset holdings.
          </p>
          <button
            className={styles.primaryButton}
            onClick={handleOpenConfirmModal}
          >
            Start Recovery Workflow
          </button>
        </div>
      ) : (
        <div className={styles.statusCard}>
          <div className={styles.headerRow}>
            <div>
              <span className={styles.label}>Reference Number</span>
              <h4 className={styles.refNum}>
                {request.referenceNumber || `#REC-${request.id.slice(0, 8)}`}
              </h4>
            </div>
            <span
              className={`${styles.badge} ${
                styles[request.status?.toLowerCase()] || styles.pending
              }`}
            >
              {request.status?.replace(/_/g, " ")}
            </span>
          </div>

          <div className={styles.timeline}>
            <TimelineStep
              title="Pending Docs"
              active={request.status === "PENDING_DOCUMENTS"}
              passed={[
                "UNDER_REVIEW",
                "APPROVED",
                "PROCESSING_BLOCKCHAIN",
                "COMPLETED",
              ].includes(request.status)}
            />
            <TimelineStep
              title="Review"
              active={request.status === "UNDER_REVIEW"}
              passed={[
                "APPROVED",
                "PROCESSING_BLOCKCHAIN",
                "COMPLETED",
              ].includes(request.status)}
            />
            <TimelineStep
              title="Approved"
              active={request.status === "APPROVED"}
              passed={["PROCESSING_BLOCKCHAIN", "COMPLETED"].includes(
                request.status,
              )}
            />
            <TimelineStep
              title="Processing"
              active={request.status === "PROCESSING_BLOCKCHAIN"}
              passed={request.status === "COMPLETED"}
            />
            <TimelineStep
              title="Completed"
              active={request.status === "COMPLETED"}
              passed={false}
              isLast
            />
          </div>

          <div className={styles.detailsGrid}>
            <div>
              <label>Initiated On</label>
              <p>
                {request.createdAt
                  ? new Date(request.createdAt).toLocaleDateString()
                  : "N/A"}
              </p>
            </div>
            <div>
              <label>Target Wallet</label>
              <p className={styles.mono}>
                {request.newWallet && request.newWallet !== "dummy"
                  ? request.newWallet
                  : "Provisioned upon approval"}
              </p>
            </div>
          </div>

          {request.status === "PENDING_DOCUMENTS" && (
            <div className={styles.actionPrompt}>
              <p>Identity verification documents are required to proceed.</p>
              <button
                className={styles.primaryButton}
                onClick={() => setIsVerifying(true)}
              >
                Continue Verification
              </button>
            </div>
          )}

          {request.status === "REJECTED" && (
            <div className={styles.actionPrompt}>
              <p>
                This recovery request was rejected. You can initiate a new
                recovery request to try again.
              </p>
              <button
                className={styles.primaryButton}
                onClick={handleOpenConfirmModal}
              >
                Start New Recovery Request
              </button>
            </div>
          )}
        </div>
      )}

      {showConfirmModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalContent}>
            <h3>Initialize Wallet Recovery</h3>
            <p>
              By starting this process, you confirm that you no longer have
              access to your primary wallet. Compliance approval and identity
              verification will be required.
            </p>
            <div className={styles.estBox}>
              <span>Estimated Review:</span>
              <strong>1–3 business days</strong>
            </div>
            <div className={styles.modalActions}>
              <button
                className={styles.secondaryButton}
                onClick={() => setShowConfirmModal(false)}
                disabled={isInitializing}
              >
                Cancel
              </button>
              <button
                className={styles.primaryButton}
                onClick={handleStartRecovery}
                disabled={isInitializing}
              >
                {isInitializing ? "Initializing..." : "Confirm & Proceed"}
              </button>
            </div>
          </div>
        </div>
      )}

      {showListingsBlocker && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-[2px]"
        >
          <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-rose-100 bg-rose-50/80 px-5 py-4">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 rounded-xl bg-rose-100 p-2 text-rose-700">
                  <AlertTriangle size={18} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Remove All Secondary Listings First
                  </h3>
                  <p className="mt-1 text-xs text-slate-600">
                    Please remove all listed items in the secondary marketplace
                    before requesting wallet recovery. Otherwise, buyers
                    attempting to fill those listings will fail with{" "}
                    <span className="font-mono font-semibold text-rose-700">
                      seller not verified
                    </span>
                    .
                  </p>
                  {blockerWallet ? (
                    <p className="mt-1 font-mono text-[11px] text-slate-500">
                      Wallet: {blockerWallet}
                    </p>
                  ) : null}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowListingsBlocker(false)}
                aria-label="Close"
                className="rounded-lg p-1 text-slate-400 hover:bg-white hover:text-slate-700"
              >
                <X size={18} />
              </button>
            </div>

            {blockingListings.length > 0 && (
              <div className="max-h-56 overflow-y-auto px-5 py-3">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 text-[10px] font-bold uppercase text-slate-500">
                    <tr>
                      <th className="py-2">Listing</th>
                      <th className="py-2">Asset</th>
                      <th className="py-2 text-right">Units</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {blockingListings.map((item) => (
                      <tr key={item.listingId}>
                        <td className="py-2 font-mono font-semibold">
                          {item.listingId}
                        </td>
                        <td className="py-2 font-mono text-slate-600">
                          {item.symbol || item.tokenAddress || "—"}
                        </td>
                        <td className="py-2 text-right font-mono tabular-nums">
                          {item.onChainAmountRaw ?? item.amountRaw ?? "0"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 bg-slate-50 px-5 py-3.5">
              <a
                href="/investor/secondary"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100"
              >
                Go to Marketplace
                <ExternalLink size={13} />
              </a>
              <button
                type="button"
                onClick={() => setShowListingsBlocker(false)}
                className="rounded-xl bg-emerald-950 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-900"
              >
                Got It
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function TimelineStep({
  title,
  active,
  passed,
  isLast = false,
}: {
  title: string;
  active: boolean;
  passed: boolean;
  isLast?: boolean;
}) {
  return (
    <div
      className={`${styles.step} ${active ? styles.active : ""} ${
        passed ? styles.passed : ""
      }`}
    >
      <div className={styles.indicator}>{passed ? "✓" : ""}</div>
      <span>{title}</span>
      {!isLast && <div className={styles.line} />}
    </div>
  );
}
