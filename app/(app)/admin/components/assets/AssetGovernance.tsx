"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import styles from "./assets.module.css";
import Alert from "@/app/integrations/Alert/Alert";
import { getOrgHeaders } from "@/app/integrations/api/organization";

interface ProductTranche {
  id: string;
  productName?: string;
  offeringStructure?: string;
  targetRaise?: number;
  minimumInvestment?: number;
  tokenSupply?: number | null;
  unitPrice?: number | null;
  tokenAddress?: string | null;
  governanceAddress?: string | null;
  legalReviewStatus?: string;
  shariahReviewStatus?: string;
  offeringStatus?: string;
}

interface AssetGovernanceProps {
  asset: any;
  onAction: () => void | Promise<void>;
  selectedProductId?: string;
  onSelectProduct?: (productId: string) => void;
}

type ReviewGateType = "LEGAL" | "SHARIAH";
type ReviewDecision = "APPROVED" | "REJECTED";

const surfaceCardStyle: React.CSSProperties = {
  marginTop: "12px",
  padding: "14px",
  borderRadius: "10px",
  border: "1px solid #e2e8f0",
  backgroundColor: "#f8fafc",
};

const fieldLabelStyle: React.CSSProperties = {
  display: "block",
  fontSize: "11px",
  fontWeight: 600,
  letterSpacing: "0.04em",
  textTransform: "uppercase",
  color: "#64748b",
  marginBottom: "6px",
};

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "8px 10px",
  borderRadius: "8px",
  border: "1px solid #cbd5e1",
  fontSize: "13px",
  fontWeight: 600,
  color: "#0f172a",
  backgroundColor: "#ffffff",
  fontVariantNumeric: "tabular-nums",
  boxSizing: "border-box",
};

const selectStyle: React.CSSProperties = {
  width: "100%",
  padding: "8px 10px",
  borderRadius: "8px",
  border: "1px solid #cbd5e1",
  fontSize: "13px",
  fontWeight: 600,
  color: "#0f172a",
  backgroundColor: "#ffffff",
  boxSizing: "border-box",
};

function getGateBadgeStyle(status?: string): React.CSSProperties {
  const base: React.CSSProperties = {
    display: "inline-flex",
    alignItems: "center",
    padding: "2px 8px",
    borderRadius: "999px",
    fontSize: "11px",
    fontWeight: 700,
    letterSpacing: "0.02em",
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

function formatSar(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "SAR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(amount) ? amount : 0);
}

export const AssetGovernance = ({
  asset,
  onAction,
  selectedProductId: controlledProductId,
  onSelectProduct,
}: AssetGovernanceProps) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [feedbackError, setFeedbackError] = useState("");
  const [feedbackSuccess, setFeedbackSuccess] = useState("");
  const [proposalDesc, setProposalDesc] = useState("");
  const [proposalDuration, setProposalDuration] = useState("86400");
  const [proposalIdToExecute, setProposalIdToExecute] = useState("");

  const products: ProductTranche[] = useMemo(
    () => (Array.isArray(asset?.products) ? asset.products : []),
    [asset?.products],
  );

  const [internalProductId, setInternalProductId] = useState<string>(
    products[0]?.id || "",
  );

  const selectedProductId =
    controlledProductId !== undefined ? controlledProductId : internalProductId;

  const handleSelectProduct = (nextId: string) => {
    if (onSelectProduct) {
      onSelectProduct(nextId);
    } else {
      setInternalProductId(nextId);
    }
  };

  useEffect(() => {
    if (
      products.length > 0 &&
      !products.some((p) => p.id === selectedProductId)
    ) {
      handleSelectProduct(products[0].id);
    } else if (products.length === 0 && selectedProductId !== "") {
      handleSelectProduct("");
    }
  }, [products, selectedProductId]);

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === selectedProductId) || null,
    [products, selectedProductId],
  );

  const hasStructuredTranche = !!selectedProduct;

  const defaultShares = useMemo(() => {
    if (
      selectedProduct?.tokenSupply &&
      Number(selectedProduct.tokenSupply) > 0
    ) {
      return String(selectedProduct.tokenSupply);
    }
    if (
      selectedProduct?.targetRaise &&
      Number(selectedProduct.targetRaise) > 0
    ) {
      return String(
        Math.max(1, Math.floor(Number(selectedProduct.targetRaise) / 100)),
      );
    }
    return "1000";
  }, [selectedProduct]);

  const defaultSharePrice = useMemo(() => {
    if (selectedProduct?.unitPrice && Number(selectedProduct.unitPrice) > 0) {
      return String(selectedProduct.unitPrice);
    }
    const shares = Number(defaultShares) || 1000;
    const raise =
      Number(selectedProduct?.targetRaise) || Number(asset?.totalValue) || 1000;
    return String(Number((raise / shares).toFixed(2)) || 1);
  }, [selectedProduct, defaultShares, asset?.totalValue]);

  const [totalSharesInput, setTotalSharesInput] =
    useState<string>(defaultShares);
  const [sharePriceInput, setSharePriceInput] =
    useState<string>(defaultSharePrice);
  const lastInitializedKeyRef = useRef<string>("");

  useEffect(() => {
    const key = `${selectedProduct?.id || "none"}:${defaultShares}:${defaultSharePrice}`;
    if (lastInitializedKeyRef.current !== key) {
      lastInitializedKeyRef.current = key;
      setTotalSharesInput(defaultShares);
      setSharePriceInput(defaultSharePrice);
    }
  }, [selectedProduct?.id, defaultShares, defaultSharePrice]);

  const isSelectedProductTokenized = !!selectedProduct?.tokenAddress;
  const isAlreadyTokenized = isSelectedProductTokenized;

  const activeGovernanceAddress =
    selectedProduct?.governanceAddress || asset?.governanceAddress || "";
  const isGovernanceActive = !!activeGovernanceAddress;

  const isAssetApproved = asset?.status === "APPROVED";
  const legalStatus = selectedProduct?.legalReviewStatus || "PENDING_REVIEW";
  const shariahStatus =
    selectedProduct?.shariahReviewStatus || "PENDING_REVIEW";
  const isLegalApproved = legalStatus === "APPROVED";
  const isShariahApproved = shariahStatus === "APPROVED";

  const canTokenizeSelected =
    hasStructuredTranche &&
    isAssetApproved &&
    isLegalApproved &&
    isShariahApproved &&
    !isSelectedProductTokenized;

  const impliedNotional = useMemo(() => {
    const s = Number(totalSharesInput);
    const p = Number(sharePriceInput);
    if (!Number.isFinite(s) || !Number.isFinite(p) || s <= 0 || p <= 0) {
      return 0;
    }
    return Math.floor(s) * p;
  }, [totalSharesInput, sharePriceInput]);

  const jsonHeaders = () => ({
    "Content-Type": "application/json",
    ...getOrgHeaders(),
  });

  const updateAssetStatus = async (newStatus: string) => {
    if (isProcessing) return;
    setFeedbackError("");
    setFeedbackSuccess("");

    let reason: string | null = null;
    if (newStatus === "REJECTED") {
      reason = prompt("Please provide a reason for rejecting this asset:");
      if (!reason || !reason.trim()) return;
      reason = reason.trim();
    }
    if (!confirm(`Confirm asset status change to ${newStatus}?`)) return;

    setIsProcessing(true);
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/admin/assets/${asset.id}/status`,
        {
          method: "PATCH",
          credentials: "include",
          headers: jsonHeaders(),
          body: JSON.stringify({ status: newStatus, rejectionReason: reason }),
        },
      );
      if (response.ok) {
        setFeedbackSuccess(`Asset status updated to ${newStatus}.`);
        await onAction();
      } else {
        const error = await response.json().catch(() => ({}));
        setFeedbackError(error.message || "Failed to update asset status.");
      }
    } catch {
      setFeedbackError("Network error occurred while updating asset status.");
    } finally {
      setIsProcessing(false);
    }
  };

  const updateProductReviewGate = async (
    gate: ReviewGateType,
    decision: ReviewDecision,
  ) => {
    if (isProcessing) return;
    setFeedbackError("");
    setFeedbackSuccess("");

    if (!selectedProduct) {
      setFeedbackError("Select a structured Investment Product tranche first.");
      return;
    }

    const gateLabel =
      gate === "LEGAL" ? "Legal Review" : "Islamic Finance (Shariah) Review";
    const productLabel = selectedProduct.productName || selectedProduct.id;

    let rejectionReason: string | undefined;
    if (decision === "REJECTED") {
      const promptReason = prompt(
        `Enter rejection reason for ${gateLabel} on "${productLabel}":`,
      );
      if (!promptReason || !promptReason.trim()) return;
      rejectionReason = promptReason.trim();
    }

    if (
      !confirm(
        `Confirm ${decision} for ${gateLabel} on tranche "${productLabel}"?`,
      )
    ) {
      return;
    }

    const payload =
      gate === "LEGAL"
        ? {
            legalReviewStatus: decision,
            ...(rejectionReason ? { rejectionReason } : {}),
          }
        : {
            shariahReviewStatus: decision,
            ...(rejectionReason ? { rejectionReason } : {}),
          };

    setIsProcessing(true);
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/products/${selectedProduct.id}/reviews`,
        {
          method: "PATCH",
          credentials: "include",
          headers: jsonHeaders(),
          body: JSON.stringify(payload),
        },
      );

      if (response.ok) {
        setFeedbackSuccess(
          `${gateLabel} marked as ${decision} for "${productLabel}".`,
        );
        await onAction();
      } else {
        const errorBody = await response.json().catch(() => ({}));
        const message = Array.isArray(errorBody.message)
          ? errorBody.message.join(", ")
          : errorBody.message ||
            `Request failed with status ${response.status}`;
        setFeedbackError(message);
      }
    } catch {
      setFeedbackError(
        "Network error occurred while updating compliance review.",
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const initializeTokenization = async () => {
    if (isProcessing) return;
    setFeedbackError("");
    setFeedbackSuccess("");

    if (!selectedProduct) {
      setFeedbackError(
        "Partner must create a structured Investment Product tranche before tokenization.",
      );
      return;
    }

    const sharesCount = Number(totalSharesInput);
    const sharePrice = Number(sharePriceInput);

    if (!Number.isFinite(sharesCount) || sharesCount <= 0) {
      setFeedbackError("Enter a valid 'Total Shares / Supply' greater than 0.");
      return;
    }
    if (!Number.isFinite(sharePrice) || sharePrice <= 0) {
      setFeedbackError("Enter a valid 'Share Price' greater than 0.");
      return;
    }

    if (!isAssetApproved) {
      setFeedbackError("Physical asset must be APPROVED first.");
      return;
    }

    if (!isLegalApproved || !isShariahApproved) {
      setFeedbackError(
        `Both Legal Review (${legalStatus}) and Islamic Finance Review (${shariahStatus}) must be APPROVED before tokenizing "${selectedProduct.productName || selectedProduct.id}".`,
      );
      return;
    }

    const targetLabel = `product tranche "${selectedProduct.productName || selectedProduct.id}"`;

    if (
      !confirm(
        `Initialize ${Math.floor(sharesCount).toLocaleString()} shares at ${formatSar(sharePrice)} per share for ${targetLabel}?`,
      )
    ) {
      return;
    }

    const endpoint = `${process.env.NEXT_PUBLIC_API_URL}/tokenization/products/${selectedProduct.id}`;

    setIsProcessing(true);
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        credentials: "include",
        headers: jsonHeaders(),
        body: JSON.stringify({
          totalShares: Math.floor(sharesCount),
          sharePrice,
        }),
      });
      if (response.ok) {
        setFeedbackSuccess(`Tokenization initialized for ${targetLabel}.`);
        await onAction();
      } else {
        const error = await response.json().catch(() => ({}));
        const message = Array.isArray(error.message)
          ? error.message.join(", ")
          : error.message || "Tokenization request failed";
        setFeedbackError(message);
      }
    } catch {
      setFeedbackError("Tokenization Service is unreachable.");
    } finally {
      setIsProcessing(false);
    }
  };

  const createProposal = async () => {
    if (isProcessing) return;
    setFeedbackError("");
    setFeedbackSuccess("");

    const cleanDesc = proposalDesc.trim();
    const numericDuration = Number(proposalDuration);

    if (!cleanDesc) {
      setFeedbackError("Define a proposal description before submitting.");
      return;
    }
    if (!Number.isFinite(numericDuration) || numericDuration <= 0) {
      setFeedbackError("Select a valid positive voting duration.");
      return;
    }

    setIsProcessing(true);
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/governance/${asset.id}/propose`,
        {
          method: "POST",
          credentials: "include",
          headers: jsonHeaders(),
          body: JSON.stringify({
            desc: cleanDesc,
            duration: Math.floor(numericDuration),
            productId: selectedProduct?.id || null,
          }),
        },
      );
      if (response.ok) {
        setFeedbackSuccess("Proposal submitted to blockchain.");
        setProposalDesc("");
        await onAction();
      } else {
        const error = await response.json().catch(() => ({}));
        setFeedbackError(error.message || "Failed to create proposal.");
      }
    } catch {
      setFeedbackError("Governance Service unreachable.");
    } finally {
      setIsProcessing(false);
    }
  };

  const executeProposal = async () => {
    if (isProcessing) return;
    setFeedbackError("");
    setFeedbackSuccess("");

    const numericId = Number(proposalIdToExecute.trim());
    if (!Number.isInteger(numericId) || numericId <= 0) {
      setFeedbackError(
        "Enter a valid positive integer Proposal ID to execute.",
      );
      return;
    }
    if (
      !confirm(
        `Confirm execution of Proposal #${numericId}? Ensure voting deadline has passed and majority voted YES.`,
      )
    ) {
      return;
    }

    setIsProcessing(true);
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/governance/${asset.id}/execute/${numericId}`,
        {
          method: "POST",
          credentials: "include",
          headers: jsonHeaders(),
          body: JSON.stringify({
            productId: selectedProduct?.id || null,
          }),
        },
      );
      if (response.ok) {
        setFeedbackSuccess(
          `Proposal #${numericId} successfully executed on-chain.`,
        );
        setProposalIdToExecute("");
        await onAction();
      } else {
        const error = await response.json().catch(() => ({}));
        setFeedbackError(error.message || "Failed to execute proposal.");
      }
    } catch {
      setFeedbackError("Governance Execution Service unreachable.");
    } finally {
      setIsProcessing(false);
    }
  };

  const triggerEmergencyLiquidation = async () => {
    if (isProcessing) return;
    setFeedbackError("");
    setFeedbackSuccess("");

    const scopeLabel = selectedProduct?.productName
      ? `tranche "${selectedProduct.productName}"`
      : `asset "${asset?.title || asset?.id}"`;

    if (
      !confirm(
        `CRITICAL: Trigger Emergency Liquidation for ${scopeLabel}? This pauses token transfers via liquidation activation.`,
      )
    ) {
      return;
    }

    setIsProcessing(true);
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/governance/${asset.id}/liquidate`,
        {
          method: "POST",
          credentials: "include",
          headers: jsonHeaders(),
          body: JSON.stringify({
            productId: selectedProduct?.id || null,
          }),
        },
      );
      if (response.ok) {
        setFeedbackSuccess(`Emergency Liquidation executed for ${scopeLabel}.`);
        await onAction();
      } else {
        const error = await response.json().catch(() => ({}));
        setFeedbackError(error.message || "Failed to trigger liquidation.");
      }
    } catch {
      setFeedbackError("Governance Service is unreachable.");
    } finally {
      setIsProcessing(false);
    }
  };

  const formattedUpdatedAt = asset?.updatedAt
    ? new Date(asset.updatedAt).toLocaleDateString()
    : "N/A";

  return (
    <div className={styles.card}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "12px",
        }}
      >
        <h3 className={styles.cardTitle} style={{ margin: 0 }}>
          Governance &amp; Issuance
        </h3>
        <span
          style={{
            fontSize: "11px",
            fontWeight: 600,
            color: "#64748b",
            backgroundColor: "#f1f5f9",
            padding: "3px 8px",
            borderRadius: "6px",
          }}
        >
          Admin Console
        </span>
      </div>

      {feedbackError && (
        <div style={{ marginBottom: "10px" }}>
          <Alert
            type="error"
            message={feedbackError}
            onClose={() => setFeedbackError("")}
          />
        </div>
      )}

      {feedbackSuccess && (
        <div style={{ marginBottom: "10px" }}>
          <Alert
            type="success"
            message={feedbackSuccess}
            onClose={() => setFeedbackSuccess("")}
          />
        </div>
      )}

      <div className={styles.actionColumn}>
        <button
          type="button"
          className={styles.btnApprove}
          disabled={isProcessing || isAssetApproved}
          onClick={() => updateAssetStatus("APPROVED")}
          style={{
            borderRadius: "8px",
            fontWeight: 600,
          }}
        >
          {isAssetApproved
            ? "Asset Due Diligence Approved"
            : "Approve Physical Asset"}
        </button>

        {products.length > 0 ? (
          <div style={surfaceCardStyle}>
            <label htmlFor="tranche-select" style={fieldLabelStyle}>
              Active Investment Tranche
            </label>
            <select
              id="tranche-select"
              value={selectedProductId}
              onChange={(e) => handleSelectProduct(e.target.value)}
              style={selectStyle}
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.productName || p.id} · {p.offeringStatus || "DRAFT"}
                </option>
              ))}
            </select>

            {selectedProduct && (
              <div style={{ marginTop: "14px" }}>
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "8px",
                    paddingBottom: "12px",
                    marginBottom: "12px",
                    borderBottom: "1px solid #e2e8f0",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      fontSize: "12px",
                    }}
                  >
                    <span style={{ color: "#475569", fontWeight: 500 }}>
                      Asset Diligence
                    </span>
                    <span style={getGateBadgeStyle(asset.status)}>
                      {asset.status}
                    </span>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      fontSize: "12px",
                    }}
                  >
                    <span style={{ color: "#475569", fontWeight: 500 }}>
                      Legal Gate
                    </span>
                    <span style={getGateBadgeStyle(legalStatus)}>
                      {legalStatus}
                    </span>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      fontSize: "12px",
                    }}
                  >
                    <span style={{ color: "#475569", fontWeight: 500 }}>
                      Shariah Gate
                    </span>
                    <span style={getGateBadgeStyle(shariahStatus)}>
                      {shariahStatus}
                    </span>
                  </div>
                </div>

                <div style={{ marginBottom: "10px" }}>
                  <div style={fieldLabelStyle}>Legal Review</div>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: "8px",
                    }}
                  >
                    <button
                      type="button"
                      disabled={
                        isProcessing ||
                        isSelectedProductTokenized ||
                        legalStatus === "APPROVED"
                      }
                      onClick={() =>
                        updateProductReviewGate("LEGAL", "APPROVED")
                      }
                      style={{
                        padding: "7px 10px",
                        borderRadius: "8px",
                        border:
                          legalStatus === "APPROVED"
                            ? "1px solid #a7f3d0"
                            : "1px solid #059669",
                        backgroundColor:
                          legalStatus === "APPROVED" ? "#ecfdf5" : "#059669",
                        color:
                          legalStatus === "APPROVED" ? "#047857" : "#ffffff",
                        fontSize: "12px",
                        fontWeight: 600,
                        cursor:
                          isProcessing ||
                          isSelectedProductTokenized ||
                          legalStatus === "APPROVED"
                            ? "not-allowed"
                            : "pointer",
                        opacity:
                          isProcessing || isSelectedProductTokenized ? 0.55 : 1,
                      }}
                    >
                      {legalStatus === "APPROVED" ? "Approved" : "Approve"}
                    </button>

                    <button
                      type="button"
                      disabled={
                        isProcessing ||
                        isSelectedProductTokenized ||
                        legalStatus === "REJECTED"
                      }
                      onClick={() =>
                        updateProductReviewGate("LEGAL", "REJECTED")
                      }
                      style={{
                        padding: "7px 10px",
                        borderRadius: "8px",
                        border: "1px solid #fca5a5",
                        backgroundColor:
                          legalStatus === "REJECTED" ? "#fef2f2" : "#ffffff",
                        color: "#b91c1c",
                        fontSize: "12px",
                        fontWeight: 600,
                        cursor:
                          isProcessing ||
                          isSelectedProductTokenized ||
                          legalStatus === "REJECTED"
                            ? "not-allowed"
                            : "pointer",
                        opacity:
                          isProcessing || isSelectedProductTokenized ? 0.55 : 1,
                      }}
                    >
                      {legalStatus === "REJECTED" ? "Rejected" : "Reject"}
                    </button>
                  </div>
                </div>

                <div>
                  <div style={fieldLabelStyle}>Islamic Finance (Shariah)</div>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: "8px",
                    }}
                  >
                    <button
                      type="button"
                      disabled={
                        isProcessing ||
                        isSelectedProductTokenized ||
                        shariahStatus === "APPROVED"
                      }
                      onClick={() =>
                        updateProductReviewGate("SHARIAH", "APPROVED")
                      }
                      style={{
                        padding: "7px 10px",
                        borderRadius: "8px",
                        border:
                          shariahStatus === "APPROVED"
                            ? "1px solid #99f6e4"
                            : "1px solid #0f766e",
                        backgroundColor:
                          shariahStatus === "APPROVED" ? "#f0fdfa" : "#0f766e",
                        color:
                          shariahStatus === "APPROVED" ? "#115e59" : "#ffffff",
                        fontSize: "12px",
                        fontWeight: 600,
                        cursor:
                          isProcessing ||
                          isSelectedProductTokenized ||
                          shariahStatus === "APPROVED"
                            ? "not-allowed"
                            : "pointer",
                        opacity:
                          isProcessing || isSelectedProductTokenized ? 0.55 : 1,
                      }}
                    >
                      {shariahStatus === "APPROVED" ? "Approved" : "Approve"}
                    </button>

                    <button
                      type="button"
                      disabled={
                        isProcessing ||
                        isSelectedProductTokenized ||
                        shariahStatus === "REJECTED"
                      }
                      onClick={() =>
                        updateProductReviewGate("SHARIAH", "REJECTED")
                      }
                      style={{
                        padding: "7px 10px",
                        borderRadius: "8px",
                        border: "1px solid #fca5a5",
                        backgroundColor:
                          shariahStatus === "REJECTED" ? "#fef2f2" : "#ffffff",
                        color: "#b91c1c",
                        fontSize: "12px",
                        fontWeight: 600,
                        cursor:
                          isProcessing ||
                          isSelectedProductTokenized ||
                          shariahStatus === "REJECTED"
                            ? "not-allowed"
                            : "pointer",
                        opacity:
                          isProcessing || isSelectedProductTokenized ? 0.55 : 1,
                      }}
                    >
                      {shariahStatus === "REJECTED" ? "Rejected" : "Reject"}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div
            style={{
              ...surfaceCardStyle,
              borderStyle: "dashed",
              fontSize: "12px",
              color: "#475569",
              lineHeight: 1.5,
            }}
          >
            No structured tranche yet. A partner must configure an{" "}
            <strong>Investment Product</strong> before tokenization can be
            initialized.
          </div>
        )}

        {hasStructuredTranche && !isAlreadyTokenized && (
          <div style={surfaceCardStyle}>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "10px",
              }}
            >
              <div>
                <label htmlFor="total-shares-input" style={fieldLabelStyle}>
                  Total Shares
                </label>
                <input
                  id="total-shares-input"
                  type="number"
                  min={1}
                  value={totalSharesInput}
                  onChange={(e) => setTotalSharesInput(e.target.value)}
                  style={inputStyle}
                />
              </div>

              <div>
                <label htmlFor="share-price-input" style={fieldLabelStyle}>
                  Share Price (SAR)
                </label>
                <input
                  id="share-price-input"
                  type="number"
                  min={0.01}
                  step="0.01"
                  value={sharePriceInput}
                  onChange={(e) => setSharePriceInput(e.target.value)}
                  style={inputStyle}
                />
              </div>
            </div>

            <div
              style={{
                marginTop: "10px",
                paddingTop: "10px",
                borderTop: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                fontSize: "12px",
              }}
            >
              <span style={{ color: "#64748b" }}>Implied Offering Value</span>
              <strong
                style={{
                  color: "#0f172a",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {formatSar(impliedNotional)}
              </strong>
            </div>
          </div>
        )}

        {hasStructuredTranche && (
          <button
            type="button"
            className={styles.btnTokenize}
            disabled={isProcessing || !canTokenizeSelected}
            onClick={initializeTokenization}
            style={{
              borderRadius: "8px",
              fontWeight: 600,
              marginTop: "4px",
            }}
          >
            {isAlreadyTokenized
              ? "Ledger Initialized"
              : "Initialize Tokenization"}
          </button>
        )}

        <button
          type="button"
          disabled={
            isProcessing || isAlreadyTokenized || asset.status === "REJECTED"
          }
          onClick={() => updateAssetStatus("REJECTED")}
          style={{
            marginTop: "4px",
            padding: "9px 12px",
            borderRadius: "8px",
            border: "1px solid #fecaca",
            backgroundColor: "#ffffff",
            color: "#b91c1c",
            fontSize: "13px",
            fontWeight: 600,
            cursor:
              isProcessing || isAlreadyTokenized || asset.status === "REJECTED"
                ? "not-allowed"
                : "pointer",
            opacity:
              isProcessing || isAlreadyTokenized || asset.status === "REJECTED"
                ? 0.5
                : 1,
          }}
        >
          {asset.status === "REJECTED" ? "Asset Rejected" : "Reject Asset"}
        </button>

        {isGovernanceActive && (
          <div
            style={{
              ...surfaceCardStyle,
              marginTop: "16px",
              backgroundColor: "#ffffff",
            }}
          >
            <div style={fieldLabelStyle}>
              On-Chain Governance
              {selectedProduct?.productName
                ? ` · ${selectedProduct.productName}`
                : ""}
            </div>

            <input
              type="text"
              placeholder="Proposal action (e.g., RENOVATION, BUYOUT)"
              value={proposalDesc}
              onChange={(e) => setProposalDesc(e.target.value)}
              style={{ ...inputStyle, marginBottom: "8px", fontWeight: 500 }}
            />

            <select
              value={proposalDuration}
              onChange={(e) => setProposalDuration(e.target.value)}
              style={{ ...selectStyle, marginBottom: "10px" }}
            >
              <option value="3600">Voting Window: 1 Hour (Test)</option>
              <option value="86400">Voting Window: 24 Hours</option>
              <option value="604800">Voting Window: 7 Days</option>
            </select>

            <button
              type="button"
              className={styles.btnApprove}
              style={{
                width: "100%",
                borderRadius: "8px",
                fontWeight: 600,
                marginBottom: "14px",
              }}
              disabled={isProcessing}
              onClick={createProposal}
            >
              Submit Proposal On-Chain
            </button>

            <div style={fieldLabelStyle}>Execute Passed Proposal</div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "92px 1fr",
                gap: "8px",
                marginBottom: "14px",
              }}
            >
              <input
                type="number"
                min={1}
                placeholder="ID #"
                value={proposalIdToExecute}
                onChange={(e) => setProposalIdToExecute(e.target.value)}
                style={inputStyle}
              />
              <button
                type="button"
                className={styles.btnTokenize}
                style={{
                  borderRadius: "8px",
                  fontWeight: 600,
                }}
                disabled={isProcessing || !proposalIdToExecute}
                onClick={executeProposal}
              >
                Execute Vote
              </button>
            </div>

            <div
              style={{
                paddingTop: "12px",
                borderTop: "1px solid #fee2e2",
              }}
            >
              <div style={{ ...fieldLabelStyle, color: "#b91c1c" }}>
                Emergency Circuit Breaker
              </div>
              <button
                type="button"
                disabled={isProcessing || asset.status === "LIQUIDATED"}
                onClick={triggerEmergencyLiquidation}
                style={{
                  width: "100%",
                  padding: "9px 12px",
                  borderRadius: "8px",
                  border: "1px solid #dc2626",
                  backgroundColor:
                    asset.status === "LIQUIDATED" ? "#fef2f2" : "#dc2626",
                  color: asset.status === "LIQUIDATED" ? "#b91c1c" : "#ffffff",
                  fontSize: "12px",
                  fontWeight: 700,
                  cursor:
                    isProcessing || asset.status === "LIQUIDATED"
                      ? "not-allowed"
                      : "pointer",
                }}
              >
                {asset.status === "LIQUIDATED"
                  ? "Asset Liquidated"
                  : "Trigger Emergency Liquidation"}
              </button>
            </div>
          </div>
        )}
      </div>

      <div className={styles.statusLogSection}>
        <div style={fieldLabelStyle}>Audit Log Excerpt</div>
        <div className={styles.logList}>
          <div className={styles.logItem}>
            <span>{formattedUpdatedAt}</span>
            <strong>Status: {asset.status}</strong>
          </div>
          {selectedProduct && (
            <div className={styles.logItem}>
              <span>Tranche Gates</span>
              <strong>
                Legal {legalStatus} · Shariah {shariahStatus}
              </strong>
            </div>
          )}
          {isGovernanceActive && (
            <div className={styles.logItem} style={{ color: "#047857" }}>
              <span>On-Chain</span>
              <strong>Gov {activeGovernanceAddress.slice(0, 10)}…</strong>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
