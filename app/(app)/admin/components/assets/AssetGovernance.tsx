"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import styles from "./assets.module.css";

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
  onAction: () => void;
}

type ReviewGateType = "LEGAL" | "SHARIAH";
type ReviewDecision = "APPROVED" | "REJECTED";

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "8px 10px",
  borderRadius: "6px",
  border: "1px solid #cbd5e1",
  fontSize: "13px",
  fontWeight: 600,
  color: "#0f172a",
  backgroundColor: "#ffffff",
  boxSizing: "border-box",
};

const selectStyle: React.CSSProperties = {
  width: "100%",
  padding: "8px 10px",
  borderRadius: "6px",
  border: "1px solid #cbd5e1",
  fontSize: "13px",
  fontWeight: 500,
  color: "#0f172a",
  backgroundColor: "#ffffff",
  boxSizing: "border-box",
};

function getGateBadgeStyle(status?: string): React.CSSProperties {
  if (status === "APPROVED") {
    return {
      backgroundColor: "#dcfce7",
      color: "#166534",
      border: "1px solid #86efac",
    };
  }
  if (status === "REJECTED") {
    return {
      backgroundColor: "#fee2e2",
      color: "#991b1b",
      border: "1px solid #fca5a5",
    };
  }
  return {
    backgroundColor: "#fef3c7",
    color: "#92400e",
    border: "1px solid #fde68a",
  };
}

export const AssetGovernance = ({ asset, onAction }: AssetGovernanceProps) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [proposalDesc, setProposalDesc] = useState("");
  const [proposalDuration, setProposalDuration] = useState("86400"); // Default 24h
  const [proposalIdToExecute, setProposalIdToExecute] = useState("");

  const products: ProductTranche[] = useMemo(
    () => (Array.isArray(asset?.products) ? asset.products : []),
    [asset?.products],
  );

  const [selectedProductId, setSelectedProductId] = useState<string>(
    products[0]?.id || "",
  );

  useEffect(() => {
    if (
      products.length > 0 &&
      !products.some((p) => p.id === selectedProductId)
    ) {
      setSelectedProductId(products[0].id);
    } else if (products.length === 0 && selectedProductId !== "") {
      setSelectedProductId("");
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

  // --- COMPLIANCE & WORKFLOW ACTIONS ---

  const updateAssetStatus = async (newStatus: string) => {
    let reason: string | null = null;
    if (newStatus === "REJECTED") {
      reason = prompt("Please provide a reason for rejecting this asset:");
      if (!reason) return;
    }
    if (!confirm(`Confirm asset status change to ${newStatus}?`)) return;

    setIsProcessing(true);
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/admin/assets/${asset.id}/status`,
        {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: newStatus, rejectionReason: reason }),
        },
      );
      if (response.ok) {
        alert(`✅ Asset status updated to ${newStatus}`);
        onAction();
      } else {
        const error = await response.json().catch(() => ({}));
        alert(`❌ Error: ${error.message || "Failed to update asset status"}`);
      }
    } catch {
      alert("❌ Network error occurred while updating asset status.");
    } finally {
      setIsProcessing(false);
    }
  };

  const updateProductReviewGate = async (
    gate: ReviewGateType,
    decision: ReviewDecision,
  ) => {
    if (!selectedProduct) {
      return alert("❌ Select a structured Investment Product tranche first.");
    }

    const gateLabel =
      gate === "LEGAL" ? "Legal Review" : "Islamic Finance (Shariah) Review";
    const productLabel = selectedProduct.productName || selectedProduct.id;

    if (decision === "REJECTED") {
      const reason = prompt(
        `Enter rejection reason for ${gateLabel} on "${productLabel}":`,
      );
      if (!reason || !reason.trim()) return;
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
        ? { legalReviewStatus: decision }
        : { shariahReviewStatus: decision };

    setIsProcessing(true);
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/products/${selectedProduct.id}/reviews`,
        {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );

      if (response.ok) {
        alert(`✅ ${gateLabel} marked as ${decision} for "${productLabel}".`);
        onAction();
      } else {
        const errorBody = await response.json().catch(() => ({}));
        const message = Array.isArray(errorBody.message)
          ? errorBody.message.join(", ")
          : errorBody.message ||
            `Request failed with status ${response.status}`;
        alert(`❌ Error: ${message}`);
      }
    } catch {
      alert("❌ Network error occurred while updating compliance review.");
    } finally {
      setIsProcessing(false);
    }
  };

  const initializeTokenization = async () => {
    if (!selectedProduct) {
      return alert(
        "❌ Tranche Required: Partner must create a structured Investment Product tranche before tokenization.",
      );
    }

    const sharesCount = Number(totalSharesInput);
    const sharePrice = Number(sharePriceInput);

    if (!Number.isFinite(sharesCount) || sharesCount <= 0) {
      return alert(
        "❌ Setup Error: Enter a valid 'Total Shares / Supply' greater than 0.",
      );
    }
    if (!Number.isFinite(sharePrice) || sharePrice <= 0) {
      return alert(
        "❌ Setup Error: Enter a valid 'Share Price' greater than 0.",
      );
    }

    if (!isAssetApproved) {
      return alert(
        "❌ Compliance Gate: Physical asset must be APPROVED first.",
      );
    }

    if (!isLegalApproved || !isShariahApproved) {
      return alert(
        `❌ Compliance Gate: Both Legal Review (${legalStatus}) and Islamic Finance Review (${shariahStatus}) must be APPROVED before tokenizing "${selectedProduct.productName || selectedProduct.id}".`,
      );
    }

    const targetLabel = `product tranche "${selectedProduct.productName || selectedProduct.id}"`;

    if (
      !confirm(
        `Initialize ${sharesCount.toLocaleString()} shares at SAR ${sharePrice.toFixed(2)} per share for ${targetLabel}?`,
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
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          totalShares: Math.floor(sharesCount),
          sharePrice,
        }),
      });
      if (response.ok) {
        alert("✅ Tokenization Success.");
        onAction();
      } else {
        const error = await response.json().catch(() => ({}));
        const message = Array.isArray(error.message)
          ? error.message.join(", ")
          : error.message || "Tokenization request failed";
        alert(`❌ Error: ${message}`);
      }
    } catch {
      alert("❌ Critical: Tokenization Service is unreachable.");
    } finally {
      setIsProcessing(false);
    }
  };

  // --- ENHANCED GOVERNANCE FLOWS ---

  const createProposal = async () => {
    if (!proposalDesc) return alert("❌ Define proposal description");
    setIsProcessing(true);
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/governance/${asset.id}/propose`,
        {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            desc: proposalDesc,
            duration: Number(proposalDuration),
            productId: selectedProduct?.id || null,
          }),
        },
      );
      if (response.ok) {
        alert("✅ Proposal submitted to blockchain.");
        setProposalDesc("");
        onAction();
      } else {
        const error = await response.json().catch(() => ({}));
        alert(`❌ Error: ${error.message || "Failed to create proposal"}`);
      }
    } catch {
      alert("❌ Governance Service unreachable.");
    } finally {
      setIsProcessing(false);
    }
  };

  const executeProposal = async () => {
    if (!proposalIdToExecute)
      return alert("❌ Enter a valid Proposal ID to execute.");
    if (
      !confirm(
        `Confirm execution of Proposal #${proposalIdToExecute}? Ensure voting deadline has passed and majority voted YES.`,
      )
    )
      return;

    setIsProcessing(true);
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/governance/${asset.id}/execute/${proposalIdToExecute}`,
        {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            productId: selectedProduct?.id || null,
          }),
        },
      );
      if (response.ok) {
        alert(
          `✅ Proposal #${proposalIdToExecute} successfully executed on-chain.`,
        );
        setProposalIdToExecute("");
        onAction();
      } else {
        const error = await response.json().catch(() => ({}));
        alert(`❌ Error: ${error.message || "Failed to execute proposal"}`);
      }
    } catch {
      alert("❌ Governance Execution Service unreachable.");
    } finally {
      setIsProcessing(false);
    }
  };

  const triggerEmergencyLiquidation = async () => {
    if (
      !confirm(
        "⚠️ CRITICAL: Trigger Emergency Liquidation? This is immutable and pauses all token transfers.",
      )
    )
      return;
    setIsProcessing(true);
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/governance/${asset.id}/liquidate`,
        {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            productId: selectedProduct?.id || null,
          }),
        },
      );
      if (response.ok) {
        alert("✅ Emergency Liquidation proposal signal sent and executed.");
        onAction();
      } else {
        const error = await response.json().catch(() => ({}));
        alert(`❌ Error: ${error.message || "Failed to trigger liquidation"}`);
      }
    } catch {
      alert("❌ Critical: Governance Service is unreachable.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className={styles.card}>
      <h3 className={styles.cardTitle}>Admin Control Workflow</h3>

      <div className={styles.actionColumn}>
        {/* 1. Physical Asset Diligence Gate */}
        <button
          type="button"
          className={styles.btnApprove}
          disabled={isProcessing || isAssetApproved}
          onClick={() => updateAssetStatus("APPROVED")}
        >
          {isAssetApproved
            ? "✓ Physical Asset Approved"
            : "Verify & Approve Asset"}
        </button>

        {/* 2. Structured InvestmentProduct Tranche & Multi-Gate Compliance */}
        {products.length > 0 ? (
          <div
            style={{
              marginTop: "10px",
              marginBottom: "8px",
              padding: "10px",
              borderRadius: "8px",
              border: "1px solid #e2e8f0",
              backgroundColor: "#f8fafc",
            }}
          >
            <label
              className={styles.label}
              style={{
                color: "#0f172a",
                marginBottom: "6px",
                display: "block",
              }}
            >
              Target Investment Product
            </label>
            <select
              value={selectedProductId}
              onChange={(e) => setSelectedProductId(e.target.value)}
              style={selectStyle}
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.productName || p.id} ({p.offeringStatus || "DRAFT"})
                </option>
              ))}
            </select>

            {selectedProduct && (
              <div style={{ marginTop: "10px", fontSize: "12px" }}>
                {/* Gate Status Matrix */}
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "6px",
                    marginBottom: "10px",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <span style={{ color: "#334155", fontWeight: 500 }}>
                      Asset Diligence
                    </span>
                    <span
                      style={{
                        ...getGateBadgeStyle(asset.status),
                        padding: "2px 8px",
                        borderRadius: "999px",
                        fontSize: "11px",
                        fontWeight: 700,
                      }}
                    >
                      {asset.status}
                    </span>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <span style={{ color: "#334155", fontWeight: 500 }}>
                      Legal Review
                    </span>
                    <span
                      style={{
                        ...getGateBadgeStyle(legalStatus),
                        padding: "2px 8px",
                        borderRadius: "999px",
                        fontSize: "11px",
                        fontWeight: 700,
                      }}
                    >
                      {legalStatus}
                    </span>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <span style={{ color: "#334155", fontWeight: 500 }}>
                      Islamic Finance (Shariah)
                    </span>
                    <span
                      style={{
                        ...getGateBadgeStyle(shariahStatus),
                        padding: "2px 8px",
                        borderRadius: "999px",
                        fontSize: "11px",
                        fontWeight: 700,
                      }}
                    >
                      {shariahStatus}
                    </span>
                  </div>
                </div>

                {/* Legal Review Approve / Reject Controls */}
                <div style={{ marginBottom: "8px" }}>
                  <div
                    style={{
                      fontSize: "11px",
                      fontWeight: 600,
                      color: "#475569",
                      marginBottom: "4px",
                    }}
                  >
                    Legal Gate Decision
                  </div>
                  <div style={{ display: "flex", gap: "6px" }}>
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
                        flex: 1,
                        padding: "6px 8px",
                        borderRadius: "6px",
                        border: "1px solid #16a34a",
                        backgroundColor:
                          legalStatus === "APPROVED" ? "#dcfce7" : "#16a34a",
                        color:
                          legalStatus === "APPROVED" ? "#166534" : "#ffffff",
                        fontSize: "11px",
                        fontWeight: 700,
                        cursor:
                          isProcessing ||
                          isSelectedProductTokenized ||
                          legalStatus === "APPROVED"
                            ? "not-allowed"
                            : "pointer",
                        opacity:
                          isProcessing || isSelectedProductTokenized ? 0.6 : 1,
                      }}
                    >
                      {legalStatus === "APPROVED"
                        ? "✓ Legal Approved"
                        : "Approve Legal"}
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
                        flex: 1,
                        padding: "6px 8px",
                        borderRadius: "6px",
                        border: "1px solid #dc2626",
                        backgroundColor:
                          legalStatus === "REJECTED" ? "#fee2e2" : "#ffffff",
                        color: "#dc2626",
                        fontSize: "11px",
                        fontWeight: 700,
                        cursor:
                          isProcessing ||
                          isSelectedProductTokenized ||
                          legalStatus === "REJECTED"
                            ? "not-allowed"
                            : "pointer",
                        opacity:
                          isProcessing || isSelectedProductTokenized ? 0.6 : 1,
                      }}
                    >
                      {legalStatus === "REJECTED"
                        ? "✕ Legal Rejected"
                        : "Reject Legal"}
                    </button>
                  </div>
                </div>

                {/* Shariah Review Approve / Reject Controls */}
                <div>
                  <div
                    style={{
                      fontSize: "11px",
                      fontWeight: 600,
                      color: "#475569",
                      marginBottom: "4px",
                    }}
                  >
                    Islamic Finance (Shariah) Gate Decision
                  </div>
                  <div style={{ display: "flex", gap: "6px" }}>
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
                        flex: 1,
                        padding: "6px 8px",
                        borderRadius: "6px",
                        border: "1px solid #0d9488",
                        backgroundColor:
                          shariahStatus === "APPROVED" ? "#ccfbf1" : "#0d9488",
                        color:
                          shariahStatus === "APPROVED" ? "#115e59" : "#ffffff",
                        fontSize: "11px",
                        fontWeight: 700,
                        cursor:
                          isProcessing ||
                          isSelectedProductTokenized ||
                          shariahStatus === "APPROVED"
                            ? "not-allowed"
                            : "pointer",
                        opacity:
                          isProcessing || isSelectedProductTokenized ? 0.6 : 1,
                      }}
                    >
                      {shariahStatus === "APPROVED"
                        ? "✓ Shariah Approved"
                        : "Approve Shariah"}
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
                        flex: 1,
                        padding: "6px 8px",
                        borderRadius: "6px",
                        border: "1px solid #dc2626",
                        backgroundColor:
                          shariahStatus === "REJECTED" ? "#fee2e2" : "#ffffff",
                        color: "#dc2626",
                        fontSize: "11px",
                        fontWeight: 700,
                        cursor:
                          isProcessing ||
                          isSelectedProductTokenized ||
                          shariahStatus === "REJECTED"
                            ? "not-allowed"
                            : "pointer",
                        opacity:
                          isProcessing || isSelectedProductTokenized ? 0.6 : 1,
                      }}
                    >
                      {shariahStatus === "REJECTED"
                        ? "✕ Shariah Rejected"
                        : "Reject Shariah"}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div
            style={{
              marginTop: "10px",
              marginBottom: "8px",
              padding: "10px",
              borderRadius: "8px",
              border: "1px dashed #cbd5e1",
              backgroundColor: "#f8fafc",
              fontSize: "12px",
              color: "#475569",
            }}
          >
            Awaiting partner to structure an <strong>Investment Product</strong>{" "}
            tranche before tokenization can be initialized.
          </div>
        )}

        {/* 3. Tranche Tokenization Parameters */}
        {hasStructuredTranche && !isAlreadyTokenized && (
          <div style={{ display: "flex", gap: "8px", marginBottom: "8px" }}>
            <div style={{ flex: 1 }}>
              <label
                className={styles.label}
                style={{
                  color: "#0f172a",
                  marginBottom: "4px",
                  display: "block",
                }}
              >
                Total Shares
              </label>
              <input
                type="number"
                min={1}
                value={totalSharesInput}
                onChange={(e) => setTotalSharesInput(e.target.value)}
                style={inputStyle}
              />
            </div>
            <div style={{ flex: 1 }}>
              <label
                className={styles.label}
                style={{
                  color: "#0f172a",
                  marginBottom: "4px",
                  display: "block",
                }}
              >
                Share Price (SAR)
              </label>
              <input
                type="number"
                min={0.01}
                step="0.01"
                value={sharePriceInput}
                onChange={(e) => setSharePriceInput(e.target.value)}
                style={inputStyle}
              />
            </div>
          </div>
        )}

        {hasStructuredTranche && (
          <button
            type="button"
            className={styles.btnTokenize}
            disabled={isProcessing || !canTokenizeSelected}
            onClick={initializeTokenization}
          >
            {isAlreadyTokenized
              ? "✓ Ledger Initialized"
              : "Initialize Tokenization"}
          </button>
        )}

        <button
          type="button"
          className={styles.btnReject}
          disabled={
            isProcessing || isAlreadyTokenized || asset.status === "REJECTED"
          }
          onClick={() => updateAssetStatus("REJECTED")}
        >
          Reject Asset
        </button>

        {isGovernanceActive && (
          <div
            style={{
              marginTop: "20px",
              borderTop: "1px solid #e5e7eb",
              paddingTop: "20px",
            }}
          >
            {/* 1. Propose Action Section */}
            <h4 className={styles.label} style={{ color: "#3b82f6" }}>
              DAO Proposal Management
              {selectedProduct?.productName
                ? ` (${selectedProduct.productName})`
                : ""}
            </h4>
            <input
              type="text"
              placeholder="Proposal (e.g., RENOVATION, BUYOUT)"
              value={proposalDesc}
              onChange={(e) => setProposalDesc(e.target.value)}
              style={{ ...inputStyle, marginBottom: "8px", fontWeight: 400 }}
            />
            <select
              value={proposalDuration}
              onChange={(e) => setProposalDuration(e.target.value)}
              style={{ ...selectStyle, marginBottom: "10px" }}
            >
              <option value="3600">Duration: 1 Hour (Test)</option>
              <option value="86400">Duration: 24 Hours</option>
              <option value="604800">Duration: 7 Days</option>
            </select>
            <button
              type="button"
              className={styles.btnApprove}
              style={{ width: "100%", marginBottom: "20px" }}
              disabled={isProcessing}
              onClick={createProposal}
            >
              Submit Proposal On-Chain
            </button>

            {/* 2. Execute Proposal Section */}
            <h4 className={styles.label} style={{ color: "#10b981" }}>
              Finalize / Execute Proposal
            </h4>
            <div style={{ display: "flex", gap: "8px", marginBottom: "20px" }}>
              <input
                type="number"
                placeholder="ID #"
                value={proposalIdToExecute}
                onChange={(e) => setProposalIdToExecute(e.target.value)}
                style={{ ...inputStyle, width: "35%" }}
              />
              <button
                type="button"
                className={styles.btnTokenize}
                style={{ flex: 1, margin: 0 }}
                disabled={isProcessing || !proposalIdToExecute}
                onClick={executeProposal}
              >
                Execute Passed Vote
              </button>
            </div>

            {/* 3. Emergency Liquidation Section */}
            <h4 className={styles.label} style={{ color: "#ef4444" }}>
              Emergency Circuit Breaker
            </h4>
            <button
              type="button"
              className={styles.btnReject}
              style={{ background: "#ef4444", color: "white", width: "100%" }}
              disabled={isProcessing || asset.status === "LIQUIDATED"}
              onClick={triggerEmergencyLiquidation}
            >
              {asset.status === "LIQUIDATED"
                ? "✓ Asset Liquidated"
                : "Trigger Emergency Liquidation"}
            </button>
          </div>
        )}
      </div>

      <div className={styles.statusLogSection}>
        <div className={styles.label}>Audit Log Excerpt</div>
        <div className={styles.logList}>
          <div className={styles.logItem}>
            <span>{new Date(asset.updatedAt).toLocaleDateString()}</span>{" "}
            <strong>Status: {asset.status}</strong>
          </div>
          {selectedProduct && (
            <div className={styles.logItem}>
              <span>Tranche</span>{" "}
              <strong>
                {legalStatus} / {shariahStatus}
              </strong>
            </div>
          )}
          {isGovernanceActive && (
            <div className={styles.logItem} style={{ color: "#3b82f6" }}>
              <span>On-Chain</span>{" "}
              <strong>
                Gov: {activeGovernanceAddress.substring(0, 10)}...
              </strong>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
