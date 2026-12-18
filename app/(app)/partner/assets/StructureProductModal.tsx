"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import styles from "./styles/SubmitAssetModal.module.css";
import Alert from "@/app/integrations/Alert/Alert";
import { X } from "lucide-react";
import type {
  InvestmentProductDraft,
  PartnerAssetRecord,
  ReviewGateStatus,
} from "@/app/integrations/types/asset-product";
import { formatCurrency } from "@/app/integrations/utils/currency";

export interface CreateInvestmentProductPayload {
  productName: string;
  offeringStructure: InvestmentProductDraft["offeringStructure"];
  minimumInvestment: number;
  targetRaise: number;
  tokenSupply: number;
  durationMonths: number;
  expectedYield: number;
  managementFeePercent?: number;
  eligibilityTier?: InvestmentProductDraft["eligibilityTier"];
  riskDisclosureSummary: string;
  legalReviewStatus?: ReviewGateStatus;
  shariahReviewStatus?: ReviewGateStatus;
}

interface Props {
  asset: PartnerAssetRecord;
  currency?: string;
  existingProduct?: InvestmentProductDraft & { tokenSupply?: number };
  isAdminReview?: boolean;
  onSaveProduct: (
    payload: CreateInvestmentProductPayload,
    existingId?: string,
  ) => Promise<void> | void;
  onClose: () => void;
}

const sectionLabelStyle: React.CSSProperties = {
  fontSize: "11px",
  fontWeight: 700,
  letterSpacing: "0.05em",
  textTransform: "uppercase",
  color: "#64748b",
  marginBottom: "8px",
};

const numericInputStyle: React.CSSProperties = {
  fontVariantNumeric: "tabular-nums",
};

function getGatePillStyle(status: ReviewGateStatus): React.CSSProperties {
  if (status === "APPROVED") {
    return {
      backgroundColor: "#ecfdf5",
      color: "#047857",
      border: "1px solid #a7f3d0",
    };
  }
  if (status === "REJECTED") {
    return {
      backgroundColor: "#fef2f2",
      color: "#b91c1c",
      border: "1px solid #fecaca",
    };
  }
  return {
    backgroundColor: "#fffbeb",
    color: "#b45309",
    border: "1px solid #fde68a",
  };
}

function formatProductError(err: unknown): string {
  const anyErr = err as any;
  const status: number | undefined = anyErr?.response?.status ?? anyErr?.status;
  const rawMessage =
    anyErr?.response?.data?.message ?? anyErr?.data?.message ?? anyErr?.message;

  const message = Array.isArray(rawMessage)
    ? rawMessage.filter(Boolean).join(" • ")
    : typeof rawMessage === "string" && rawMessage.trim()
      ? rawMessage.trim()
      : "Failed to save investment product structure.";

  const lower = message.toLowerCase();

  if (status === 401 || lower.includes("unauthorized")) {
    return "Your session has expired. Please sign in again before structuring a product.";
  }
  if (status === 403) {
    return message;
  }
  return message;
}

export default function StructureProductModal({
  asset,
  currency = "SAR",
  existingProduct,
  isAdminReview = false,
  onSaveProduct,
  onClose,
}: Props) {
  const [productName, setProductName] = useState(
    existingProduct?.productName || `${asset.name} — Income Tranche`,
  );
  const [offeringStructure, setOfferingStructure] = useState<
    InvestmentProductDraft["offeringStructure"]
  >(existingProduct?.offeringStructure || "MURABAHA");
  const [minimumInvestment, setMinimumInvestment] = useState<string>(
    String(existingProduct?.minimumInvestment ?? 10000),
  );
  const [targetRaise, setTargetRaise] = useState<string>(
    String(existingProduct?.targetRaise ?? asset.target ?? 1000000),
  );
  const [tokenSupply, setTokenSupply] = useState<string>(
    String(existingProduct?.tokenSupply ?? 1000),
  );
  const [durationMonths, setDurationMonths] = useState<string>(
    String(existingProduct?.durationMonths ?? 24),
  );
  const [expectedYield, setExpectedYield] = useState<string>(
    String(existingProduct?.expectedYield ?? asset.roi ?? 10),
  );
  const [managementFeePercent, setManagementFeePercent] = useState<string>(
    String(existingProduct?.managementFeePercent ?? 1.5),
  );
  const [eligibilityTier, setEligibilityTier] = useState<
    InvestmentProductDraft["eligibilityTier"]
  >(existingProduct?.eligibilityTier || "INSTITUTIONAL");
  const [legalReviewStatus, setLegalReviewStatus] = useState<ReviewGateStatus>(
    existingProduct?.legalReviewStatus || "PENDING_REVIEW",
  );
  const [shariahReviewStatus, setShariahReviewStatus] =
    useState<ReviewGateStatus>(
      existingProduct?.shariahReviewStatus || "PENDING_REVIEW",
    );
  const [riskDisclosureSummary, setRiskDisclosureSummary] = useState(
    existingProduct?.riskDisclosureSummary ||
      "Subject to real-estate market, occupancy, counterparty, and liquidity risks. Structured product tokens represent contractual/beneficial product rights per offering terms and do not constitute automatic transfer of physical property title.",
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const alertRef = useRef<HTMLDivElement | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeRef = useRef(true);

  useEffect(() => {
    activeRef.current = true;
    return () => {
      activeRef.current = false;
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (error || success) {
      alertRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    }
  }, [error, success]);

  const canPublishOffering =
    legalReviewStatus === "APPROVED" && shariahReviewStatus === "APPROVED";

  const parsedTarget = useMemo(() => {
    const val = Number(targetRaise);
    return Number.isFinite(val) && val > 0 ? val : 0;
  }, [targetRaise]);

  const parsedSupply = useMemo(() => {
    const val = Number(tokenSupply);
    return Number.isFinite(val) && val > 0 ? val : 0;
  }, [tokenSupply]);

  const parsedMinInv = useMemo(() => {
    const val = Number(minimumInvestment);
    return Number.isFinite(val) && val > 0 ? val : 0;
  }, [minimumInvestment]);

  const estimatedUnitPrice =
    parsedTarget > 0 && parsedSupply > 0 ? parsedTarget / parsedSupply : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!productName.trim()) {
      setError("Please provide an investment product name.");
      return;
    }

    const minInv = Number(minimumInvestment);
    const raiseAmt = Number(targetRaise);
    const supplyAmt = Number(tokenSupply);
    const tenor = Math.trunc(Number(durationMonths));
    const yieldPct = Number(expectedYield);
    const feePct = Number(managementFeePercent);

    if (!Number.isFinite(minInv) || minInv <= 0) {
      setError("Minimum investment must be greater than zero.");
      return;
    }
    if (!Number.isFinite(raiseAmt) || raiseAmt <= 0) {
      setError("Target raise must be greater than zero.");
      return;
    }
    if (!Number.isFinite(supplyAmt) || supplyAmt <= 0) {
      setError("Token supply must be greater than zero.");
      return;
    }
    if (minInv > raiseAmt) {
      setError("Minimum investment cannot exceed the tranche target raise.");
      return;
    }
    if (!Number.isFinite(tenor) || tenor < 1) {
      setError("Duration (months) must be at least 1.");
      return;
    }
    if (!Number.isFinite(yieldPct) || yieldPct < 0) {
      setError("Indicative yield cannot be negative.");
      return;
    }
    if (!Number.isFinite(feePct) || feePct < 0) {
      setError("Fee disclosure cannot be negative.");
      return;
    }
    if (!riskDisclosureSummary.trim()) {
      setError("Please provide an offering terms and risk disclosure summary.");
      return;
    }

    const payload: CreateInvestmentProductPayload = {
      productName: productName.trim(),
      offeringStructure,
      minimumInvestment: minInv,
      targetRaise: raiseAmt,
      tokenSupply: supplyAmt,
      durationMonths: tenor,
      expectedYield: yieldPct,
      managementFeePercent: feePct,
      eligibilityTier,
      riskDisclosureSummary: riskDisclosureSummary.trim(),
      ...(isAdminReview ? { legalReviewStatus, shariahReviewStatus } : {}),
    };

    try {
      setSubmitting(true);
      await onSaveProduct(payload, existingProduct?.id);
      if (!activeRef.current) return;
      setSuccess(
        canPublishOffering
          ? "Investment product saved with Legal & Islamic Finance approvals."
          : "Investment product saved in Pending Approval until Legal and Islamic Finance reviews are approved.",
      );
      closeTimerRef.current = setTimeout(() => {
        if (activeRef.current) onClose();
      }, 900);
    } catch (err: unknown) {
      if (activeRef.current) {
        setError(formatProductError(err));
      }
    } finally {
      if (activeRef.current) {
        setSubmitting(false);
      }
    }
  };

  return (
    <div className={styles.overlay}>
      <div
        className={styles.modal}
        style={{
          borderRadius: "14px",
          border: "1px solid #e2e8f0",
          backgroundColor: "#ffffff",
        }}
      >
        <div
          className={styles.header}
          style={{
            borderBottom: "1px solid #e2e8f0",
            paddingBottom: "14px",
          }}
        >
          <div>
            <div style={sectionLabelStyle}>Tranche Structuring</div>
            <h3 style={{ margin: 0, color: "#0f172a" }}>
              Structure Investment Product
            </h3>
            <span
              className={styles.modalSub}
              style={{ display: "block", marginTop: "4px", color: "#475569" }}
            >
              Asset: <strong>{asset.name}</strong> ({asset.type}) &bull;
              Settlement: <strong>{currency}</strong>
            </span>
          </div>
          <button
            className={styles.closeBtn}
            onClick={onClose}
            type="button"
            disabled={submitting}
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        <div ref={alertRef} className={styles.stickyAlertContainer}>
          {error && (
            <Alert type="error" message={error} onClose={() => setError("")} />
          )}
          {success && (
            <Alert
              type="success"
              message={success}
              onClose={() => setSuccess("")}
            />
          )}
          {!canPublishOffering && (
            <Alert
              type="info"
              message="Tranche issuance remains gated until both Legal Review and Islamic Finance (Shariah) Review are marked Approved."
            />
          )}
        </div>

        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.formGrid}>
            <label style={{ color: "#0f172a", fontWeight: 600 }}>
              Investment Product Name
              <input
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                placeholder="e.g. Commercial Yield Tranche A"
              />
            </label>

            <label style={{ color: "#0f172a", fontWeight: 600 }}>
              Islamic Finance Structure
              <select
                value={offeringStructure}
                onChange={(e) =>
                  setOfferingStructure(
                    e.target
                      .value as InvestmentProductDraft["offeringStructure"],
                  )
                }
              >
                <option value="MURABAHA">Murabaha Structure</option>
                <option value="MUSHARAKAH">Musharakah Partnership</option>
                <option value="IJARAH">Ijarah Lease Structure</option>
                <option value="SPV_NOTE">Structured SPV Note</option>
              </select>
            </label>
          </div>

          <div className={styles.formGridTriple}>
            <label style={{ color: "#0f172a", fontWeight: 600 }}>
              Min Ticket ({currency})
              <input
                type="number"
                min={1}
                style={numericInputStyle}
                value={minimumInvestment}
                onChange={(e) => setMinimumInvestment(e.target.value)}
              />
            </label>

            <label style={{ color: "#0f172a", fontWeight: 600 }}>
              Target Raise ({currency})
              <input
                type="number"
                min={1}
                style={numericInputStyle}
                value={targetRaise}
                onChange={(e) => setTargetRaise(e.target.value)}
              />
            </label>

            <label style={{ color: "#0f172a", fontWeight: 600 }}>
              Token Supply
              <input
                type="number"
                min={1}
                step="any"
                style={numericInputStyle}
                value={tokenSupply}
                onChange={(e) => setTokenSupply(e.target.value)}
              />
            </label>
          </div>

          <div className={styles.formGrid}>
            <label style={{ color: "#0f172a", fontWeight: 600 }}>
              Tenor / Duration (Months)
              <input
                type="number"
                min={1}
                step={1}
                style={numericInputStyle}
                value={durationMonths}
                onChange={(e) => setDurationMonths(e.target.value)}
              />
            </label>

            <label style={{ color: "#0f172a", fontWeight: 600 }}>
              Indicative Yield (% APY)
              <input
                type="number"
                min={0}
                step="0.1"
                style={numericInputStyle}
                value={expectedYield}
                onChange={(e) => setExpectedYield(e.target.value)}
              />
            </label>
          </div>

          <div className={styles.formGrid}>
            <label style={{ color: "#0f172a", fontWeight: 600 }}>
              Management Fee (% p.a.)
              <input
                type="number"
                min={0}
                step="0.1"
                style={numericInputStyle}
                value={managementFeePercent}
                onChange={(e) => setManagementFeePercent(e.target.value)}
              />
            </label>

            <label style={{ color: "#0f172a", fontWeight: 600 }}>
              Investor Eligibility Tier
              <select
                value={eligibilityTier}
                onChange={(e) =>
                  setEligibilityTier(
                    e.target.value as InvestmentProductDraft["eligibilityTier"],
                  )
                }
              >
                <option value="INSTITUTIONAL">Institutional Only</option>
                <option value="QUALIFIED_INVESTORS">
                  Qualified / Accredited
                </option>
                <option value="RETAIL_ELIGIBLE">Eligible Participants</option>
              </select>
            </label>
          </div>

          <div
            style={{
              padding: "12px 14px",
              borderRadius: "10px",
              border: "1px solid #e2e8f0",
              backgroundColor: "#f8fafc",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "8px",
                marginBottom: "10px",
                flexWrap: "wrap",
              }}
            >
              <span style={{ ...sectionLabelStyle, marginBottom: 0 }}>
                Dual-Gate Compliance Status
              </span>
              <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                <span
                  style={{
                    ...getGatePillStyle(legalReviewStatus),
                    padding: "2px 8px",
                    borderRadius: "999px",
                    fontSize: "10px",
                    fontWeight: 700,
                  }}
                >
                  Legal: {legalReviewStatus.replaceAll("_", " ")}
                </span>
                <span
                  style={{
                    ...getGatePillStyle(shariahReviewStatus),
                    padding: "2px 8px",
                    borderRadius: "999px",
                    fontSize: "10px",
                    fontWeight: 700,
                  }}
                >
                  Shariah: {shariahReviewStatus.replaceAll("_", " ")}
                </span>
              </div>
            </div>

            <div className={styles.formGrid}>
              <label style={{ color: "#0f172a", fontWeight: 600 }}>
                Legal Review Gate
                <select
                  value={legalReviewStatus}
                  disabled={!isAdminReview}
                  onChange={(e) =>
                    setLegalReviewStatus(e.target.value as ReviewGateStatus)
                  }
                >
                  <option value="DRAFT">Draft</option>
                  <option value="PENDING_REVIEW">Pending Review</option>
                  <option value="APPROVED">Approved</option>
                  <option value="REJECTED">Rejected</option>
                </select>
              </label>

              <label style={{ color: "#0f172a", fontWeight: 600 }}>
                Islamic Finance Gate
                <select
                  value={shariahReviewStatus}
                  disabled={!isAdminReview}
                  onChange={(e) =>
                    setShariahReviewStatus(e.target.value as ReviewGateStatus)
                  }
                >
                  <option value="DRAFT">Draft</option>
                  <option value="PENDING_REVIEW">Pending Review</option>
                  <option value="APPROVED">Approved</option>
                  <option value="REJECTED">Rejected</option>
                </select>
              </label>
            </div>
          </div>

          <label style={{ color: "#0f172a", fontWeight: 600 }}>
            Offering Terms, Risks &amp; Token Rights Disclosure
            <textarea
              value={riskDisclosureSummary}
              onChange={(e) => setRiskDisclosureSummary(e.target.value)}
            />
          </label>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
              gap: "10px",
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
              borderRadius: "10px",
              padding: "12px",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            <div>
              <div style={{ ...sectionLabelStyle, marginBottom: "2px" }}>
                Target Raise
              </div>
              <div
                style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a" }}
              >
                {formatCurrency(parsedTarget, currency)}
              </div>
            </div>

            <div>
              <div style={{ ...sectionLabelStyle, marginBottom: "2px" }}>
                Min Ticket
              </div>
              <div
                style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a" }}
              >
                {formatCurrency(parsedMinInv, currency)}
              </div>
            </div>

            <div>
              <div style={{ ...sectionLabelStyle, marginBottom: "2px" }}>
                Implied Unit Price
              </div>
              <div
                style={{ fontSize: "13px", fontWeight: 700, color: "#047857" }}
              >
                {estimatedUnitPrice > 0
                  ? formatCurrency(estimatedUnitPrice, currency)
                  : "—"}
              </div>
            </div>

            <div>
              <div style={{ ...sectionLabelStyle, marginBottom: "2px" }}>
                Readiness
              </div>
              <div
                style={{ fontSize: "12px", fontWeight: 700, color: "#334155" }}
              >
                {canPublishOffering ? "Ready for Issuance" : "Gated"}
              </div>
            </div>
          </div>

          <button
            type="submit"
            className={styles.submitBtn}
            disabled={submitting}
            style={{ borderRadius: "8px", fontWeight: 600 }}
          >
            {submitting
              ? "Saving Tranche..."
              : "Save Investment Product Structure"}
          </button>
        </form>
      </div>
    </div>
  );
}
