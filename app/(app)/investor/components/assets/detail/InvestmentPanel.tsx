"use client";

import React, { useState, useEffect } from "react";
import styles from "./Details.module.css";
import { useRouter } from "next/navigation";
import InvestmentModal from "./InvestmentModal";
import ModalSuccess from "./ModalSucces";
import { useAlert } from "@/app/integrations/Alert/AlertContext";
import { investApi } from "../../../../../integrations/api/invest";
import { ShieldCheck, TrendingUp, Wallet } from "lucide-react";

interface InvestmentPanelProps {
  assetId: string;
  productId?: string;
  productName?: string;
  isTokenized?: boolean;
  offeringStatus?: string;
  min: number;
  roi: number;
  tenure: number;
}

export default function InvestmentPanel({
  assetId,
  productId,
  productName,
  isTokenized = true,
  offeringStatus,
  min,
  roi,
  tenure,
}: InvestmentPanelProps) {
  const [showModal, setShowModal] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [amountInvested, setAmountInvested] = useState(0);
  const [userBalance, setUserBalance] = useState<number | null>(null);
  const [lastInvestmentId, setLastInvestmentId] = useState<string | null>(null);

  const { showAlert } = useAlert();
  const router = useRouter();

  const projectedProfit = (min * (roi / 100) * (tenure / 12)).toFixed(0);

  useEffect(() => {
    let active = true;

    const fetchBalance = async () => {
      try {
        const balanceData = await investApi.getWalletBalance();
        if (active) {
          setUserBalance(balanceData?.availableBalance ?? null);
        }
      } catch (err) {
        if (active) console.error("Data fetch error:", err);
      }
    };

    fetchBalance();

    return () => {
      active = false;
    };
  }, [assetId]);

  useEffect(() => {
    if (!isProcessing || !lastInvestmentId) return;
    let active = true;

    const interval = setInterval(async () => {
      try {
        const data = await investApi.checkInvestmentStatus(lastInvestmentId);
        if (!active) return;

        if (data.status === "CONFIRMED") {
          setIsProcessing(false);
          setLastInvestmentId(null);
          clearInterval(interval);
          setShowSuccess(true);
        } else if (data.status === "FAILED") {
          setIsProcessing(false);
          setLastInvestmentId(null);
          showAlert(
            "error",
            data.failureReason ||
              "Blockchain verification failed. Reserved shares have been restored.",
          );
          clearInterval(interval);
        }
      } catch (err) {
        if (active) console.error("Polling error:", err);
      }
    }, 3000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [isProcessing, lastInvestmentId, showAlert]);

  const handleInvestSubmit = async (
    amount: number,
    settlementMode: "OFF_CHAIN" | "ON_CHAIN",
    investmentId?: string,
  ) => {
    setAmountInvested(amount);
    setShowModal(false);

    if (settlementMode === "OFF_CHAIN") {
      setShowSuccess(true);
    } else if (investmentId) {
      setLastInvestmentId(investmentId);
      setIsProcessing(true);
      showAlert("info", "On-chain transaction submitted. Verifying hash...");
    }
  };

  const isTrancheReady =
    isTokenized && (!offeringStatus || offeringStatus === "ACTIVE");
  const isBalanceLow = userBalance !== null && userBalance < min;

  return (
    <>
      <div className={styles.panelCard}>
        <div className={styles.panelHeader}>
          <div>
            <div className={styles.panelTitle}>Secure Investment</div>
            <div className={styles.panelSub}>
              {productName
                ? `Tranche: ${productName}`
                : "Fractional Vault Entry"}
            </div>
          </div>
          <div
            style={{
              color: isTrancheReady ? "#059669" : "#b45309",
              display: "flex",
              alignItems: "center",
              gap: "5px",
              fontSize: "0.7rem",
              background: isTrancheReady ? "#ecfdf5" : "#fef3c7",
              border: `1px solid ${isTrancheReady ? "#a7f3d0" : "#fde68a"}`,
              padding: "3px 10px",
              borderRadius: "9999px",
              fontWeight: "700",
              textTransform: "uppercase",
            }}
          >
            <span>●</span>{" "}
            {isTrancheReady ? "ESCROW ACTIVE" : offeringStatus || "PENDING"}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            background: "#f8fafc",
            border: "1px solid #e2e8f0",
            padding: "10px 14px",
            borderRadius: "12px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <Wallet size={15} color="#64748b" />
            <span
              style={{
                fontSize: "0.8rem",
                color: "#64748b",
                fontWeight: "600",
              }}
            >
              Available Balance
            </span>
          </div>
          <strong
            style={{
              color: isBalanceLow ? "#dc2626" : "#0f172a",
              fontWeight: "700",
              fontSize: "0.95rem",
            }}
          >
            SAR {userBalance?.toLocaleString() ?? "---"}
          </strong>
        </div>

        <div className={styles.summaryBox}>
          <div className={styles.summaryRow}>
            <span>Minimum Entry</span>
            <strong>SAR {min.toLocaleString()}</strong>
          </div>
          <div className={styles.summaryRow}>
            <span>Expected Profit (Min)</span>
            <strong style={{ color: "#059669" }}>
              +SAR {parseInt(projectedProfit).toLocaleString()}
            </strong>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            fontSize: "0.8rem",
            color: "#475569",
            padding: "0 2px",
          }}
        >
          <TrendingUp size={15} color="#059669" />
          <span>
            Target Yield:{" "}
            <strong style={{ color: "#0f172a" }}>{roi}% p.a.</strong> over{" "}
            {tenure} months
          </span>
        </div>

        <button
          className={styles.ctaBtn}
          onClick={() => setShowModal(true)}
          disabled={isProcessing || isBalanceLow || !isTrancheReady}
        >
          {isProcessing
            ? "Syncing with Chain..."
            : !isTrancheReady
              ? "Awaiting Tokenization"
              : isBalanceLow
                ? "Top up Wallet to Invest"
                : "Invest Now"}
        </button>

        <div
          style={{
            borderTop: "1px solid #f1f5f9",
            paddingTop: "12px",
            marginTop: "2px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              color: "#64748b",
              fontSize: "0.725rem",
              marginBottom: "6px",
              fontWeight: "600",
            }}
          >
            <ShieldCheck size={14} color="#059669" />
            <span>Encrypted Assets & Smart Contract Verification</span>
          </div>
          <p className={styles.disclaimerText} style={{ textAlign: "left" }}>
            *Funds are securely locked in the Remzik Vault. SAR{" "}
            {min.toLocaleString()} represents the fractional token baseline.
          </p>
        </div>
      </div>

      {showModal && (
        <InvestmentModal
          assetId={assetId}
          productId={productId}
          productName={productName}
          isTokenized={isTokenized}
          offeringStatus={offeringStatus}
          min={min}
          max={userBalance || 0}
          onClose={() => setShowModal(false)}
          onConfirm={handleInvestSubmit}
        />
      )}

      {showSuccess && (
        <ModalSuccess
          amount={amountInvested}
          onClose={() => {
            setShowSuccess(false);
            router.push("/investor/portfolio");
          }}
        />
      )}
    </>
  );
}
