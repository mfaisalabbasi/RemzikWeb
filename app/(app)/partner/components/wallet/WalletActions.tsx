"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./Wallet.module.css";
import api from "@/app/integrations/lib/axios";
import { useAlert } from "@/app/integrations/Alert/AlertContext";
import { formatCurrency } from "@/app/integrations/utils/currency";
import { ArrowUpRight, Plus, X } from "lucide-react";

interface WalletActionsProps {
  onRefresh: () => void;
  role?: "INVESTOR" | "PARTNER";
  currency?: string;
  availableBalance?: number;
  onRequestPayout?: (amount: number) => Promise<void> | void;
}

export default function WalletActions({
  onRefresh,
  role = "INVESTOR",
  currency = "SAR",
  availableBalance = 0,
  onRequestPayout,
}: WalletActionsProps) {
  const [loading, setLoading] = useState(false);
  const [payoutOpen, setPayoutOpen] = useState(false);
  const [payoutAmount, setPayoutAmount] = useState("");
  const [submittingPayout, setSubmittingPayout] = useState(false);
  const { showAlert } = useAlert();
  const activeRef = useRef(true);
  const refreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    activeRef.current = true;
    return () => {
      activeRef.current = false;
      if (refreshTimerRef.current) {
        clearTimeout(refreshTimerRef.current);
      }
    };
  }, []);

  const isPartner = role === "PARTNER";
  const maxAvailable = Math.max(0, Number(availableBalance) || 0);

  const handleDummyDeposit = async () => {
    if (loading) return;
    setLoading(true);
    try {
      await api.post("/wallet/dummy-topup", { amount: 5000 });
      if (!activeRef.current) return;
      showAlert(
        "success",
        `${formatCurrency(5000, currency)} added to wallet.`,
      );
      refreshTimerRef.current = setTimeout(() => {
        if (activeRef.current) onRefresh();
      }, 500);
    } catch (err) {
      if (activeRef.current) {
        showAlert("error", "Failed to process deposit.");
      }
    } finally {
      if (activeRef.current) {
        setLoading(false);
      }
    }
  };

  const handleOpenWithdraw = () => {
    if (!isPartner) {
      showAlert("info", "Withdrawal feature coming soon!");
      return;
    }
    setPayoutAmount("");
    setPayoutOpen(true);
  };

  const handleConfirmPayout = async () => {
    if (submittingPayout) return;
    const numericAmount = Number(payoutAmount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      showAlert("error", "Enter a valid payout amount greater than zero.");
      return;
    }
    if (numericAmount > maxAvailable) {
      showAlert(
        "error",
        `Requested amount exceeds available settled balance (${formatCurrency(maxAvailable, currency)}).`,
      );
      return;
    }

    setSubmittingPayout(true);
    try {
      if (onRequestPayout) {
        await onRequestPayout(numericAmount);
      }
      if (!activeRef.current) return;
      showAlert(
        "success",
        `Corporate payout request for ${formatCurrency(numericAmount, currency)} submitted for settlement.`,
      );
      setPayoutOpen(false);
      setPayoutAmount("");
      onRefresh();
    } catch (err: any) {
      if (activeRef.current) {
        showAlert(
          "error",
          err?.response?.data?.message ||
            err?.message ||
            "Unable to submit corporate payout request.",
        );
      }
    } finally {
      if (activeRef.current) {
        setSubmittingPayout(false);
      }
    }
  };

  return (
    <>
      <div className={styles.actions}>
        {!isPartner && (
          <button
            className={styles.primary}
            onClick={handleDummyDeposit}
            disabled={loading}
          >
            <Plus size={16} />
            {loading
              ? "Processing..."
              : `Deposit (Demo ${formatCurrency(5000, currency)})`}
          </button>
        )}
        <button className={styles.primary} onClick={handleOpenWithdraw}>
          <ArrowUpRight size={16} />
          {isPartner ? "Request Corporate Payout" : "Withdraw Funds"}
        </button>
      </div>

      {isPartner && payoutOpen && (
        <div
          style={{
            marginTop: "12px",
            padding: "16px",
            borderRadius: "10px",
            border: "1px solid #e2e8f0",
            backgroundColor: "#ffffff",
            display: "flex",
            flexDirection: "column",
            gap: "10px",
            maxWidth: "420px",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <strong style={{ fontSize: "14px" }}>
              Corporate Payout Request
            </strong>
            <button
              type="button"
              onClick={() => setPayoutOpen(false)}
              style={{
                background: "transparent",
                border: "none",
                cursor: "pointer",
              }}
            >
              <X size={16} />
            </button>
          </div>
          <small style={{ color: "#64748b" }}>
            Available Settled Balance: {formatCurrency(maxAvailable, currency)}
          </small>
          <input
            type="number"
            min="0"
            step="0.01"
            placeholder={`Amount (${currency})`}
            value={payoutAmount}
            onChange={(e) => setPayoutAmount(e.target.value)}
            style={{
              padding: "8px 12px",
              borderRadius: "8px",
              border: "1px solid #cbd5e1",
            }}
          />
          <div style={{ display: "flex", gap: "8px" }}>
            <button
              type="button"
              className={styles.primary}
              disabled={submittingPayout}
              onClick={handleConfirmPayout}
            >
              {submittingPayout ? "Submitting..." : "Confirm Payout Request"}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
