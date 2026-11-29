"use client";

import { useState } from "react";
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
    String(existingProduct?.targetRaise ?? (asset.target || 1000000)),
  );
  const [tokenSupply, setTokenSupply] = useState<string>(
    String(existingProduct?.tokenSupply ?? 1000),
  );
  const [durationMonths, setDurationMonths] = useState<string>(
    String(existingProduct?.durationMonths ?? 24),
  );
  const [expectedYield, setExpectedYield] = useState<string>(
    String(existingProduct?.expectedYield ?? (asset.roi || 10)),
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

  const canPublishOffering =
    legalReviewStatus === "APPROVED" && shariahReviewStatus === "APPROVED";

  const parsedTarget = Number(targetRaise) || 0;
  const parsedSupply = Number(tokenSupply) || 0;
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
      setSuccess(
        canPublishOffering
          ? "Investment product saved with Legal & Islamic Finance approvals."
          : "Investment product saved in Pending Approval until Legal and Islamic Finance reviews are approved.",
      );
      setTimeout(() => {
        onClose();
      }, 900);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to save investment product structure.";
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.overlay}>
      <div className={styles.modal}>
        <div className={styles.header}>
          <div>
            <h3>Structure Investment Product</h3>
            <span className={styles.modalSub}>
              Underlying Asset: <strong>{asset.name}</strong> ({asset.type}) •
              Currency: {currency}
            </span>
          </div>
          <button
            className={styles.closeBtn}
            onClick={onClose}
            type="button"
            disabled={submitting}
          >
            <X size={18} />
          </button>
        </div>

        <div className={styles.stickyAlertContainer}>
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
              message="Offering publication is gated until both Legal Review and Islamic Finance (Shariah) Review are marked Approved."
            />
          )}
        </div>

        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.formGrid}>
            <label>
              Investment Product Name
              <input
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                placeholder="e.g. Commercial Yield Tranche A"
              />
            </label>

            <label>
              Shariah / Offering Structure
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
            <label>
              Min Investment ({currency})
              <input
                type="number"
                min={1}
                value={minimumInvestment}
                onChange={(e) => setMinimumInvestment(e.target.value)}
              />
            </label>

            <label>
              Target Offering ({currency})
              <input
                type="number"
                min={1}
                value={targetRaise}
                onChange={(e) => setTargetRaise(e.target.value)}
              />
            </label>

            <label>
              Token Supply
              <input
                type="number"
                min={1}
                step="any"
                value={tokenSupply}
                onChange={(e) => setTokenSupply(e.target.value)}
              />
            </label>
          </div>

          <div className={styles.formGrid}>
            <label>
              Tenor / Duration (Months)
              <input
                type="number"
                min={1}
                step={1}
                value={durationMonths}
                onChange={(e) => setDurationMonths(e.target.value)}
              />
            </label>

            <label>
              Indicative Yield (% APY)
              <input
                type="number"
                min={0}
                step="0.1"
                value={expectedYield}
                onChange={(e) => setExpectedYield(e.target.value)}
              />
            </label>
          </div>

          <div className={styles.formGrid}>
            <label>
              Fee Disclosure (% p.a.)
              <input
                type="number"
                min={0}
                step="0.1"
                value={managementFeePercent}
                onChange={(e) => setManagementFeePercent(e.target.value)}
              />
            </label>

            <label>
              Investor Eligibility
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

          <div className={styles.formGrid}>
            <label>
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

            <label>
              Islamic Finance Review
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

          <label>
            Offering Terms, Risks &amp; Token Rights Disclosure
            <textarea
              value={riskDisclosureSummary}
              onChange={(e) => setRiskDisclosureSummary(e.target.value)}
            />
          </label>

          <div
            style={{
              fontSize: "12px",
              color: "#475569",
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
              borderRadius: "8px",
              padding: "10px 12px",
            }}
          >
            Summary: Target{" "}
            <strong>{formatCurrency(parsedTarget, currency)}</strong> &bull;
            Supply: <strong>{parsedSupply.toLocaleString()} tokens</strong>{" "}
            {estimatedUnitPrice > 0 && (
              <>
                (&approx;{" "}
                <strong>{formatCurrency(estimatedUnitPrice, currency)}</strong>{" "}
                / token) &bull;{" "}
              </>
            )}
            Min{" "}
            <strong>
              {formatCurrency(Number(minimumInvestment) || 0, currency)}
            </strong>{" "}
            &bull; Status:{" "}
            <strong>
              {canPublishOffering
                ? "Ready for Offering Approval"
                : "Gated (Pending Legal & Islamic Finance Sign-Off)"}
            </strong>
          </div>

          <button
            type="submit"
            className={styles.submitBtn}
            disabled={submitting}
          >
            {submitting ? "Saving..." : "Save Investment Product Structure"}
          </button>
        </form>
      </div>
    </div>
  );
}
