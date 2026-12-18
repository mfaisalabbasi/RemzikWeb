"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAppWallet } from "@/app/integrations/context/WalletContext";
import api from "@/app/integrations/lib/axios";
import { investApi } from "../../../../../integrations/api/invest";
import styles from "./Invest.module.css";
import { Wallet, Cpu, Loader2, X, ShieldCheck } from "lucide-react";

interface ModalProps {
  assetId: string;
  productId?: string;
  productName?: string;
  isTokenized?: boolean;
  offeringStatus?: string;
  min: number;
  max: number;
  onClose: () => void;
  onConfirm: (
    amount: number,
    settlementMode: "OFF_CHAIN" | "ON_CHAIN",
    investmentId?: string,
  ) => void;
}

const PENDING_STATUSES = new Set(["PENDING", "PROCESSING", "QUEUED"]);

export default function InvestmentModal({
  assetId,
  productId,
  productName,
  isTokenized = true,
  offeringStatus,
  min,
  max,
  onClose,
  onConfirm,
}: ModalProps) {
  const router = useRouter();
  const [amount, setAmount] = useState<number>(min);
  const [settlementMode, setSettlementMode] = useState<
    "OFF_CHAIN" | "ON_CHAIN"
  >("OFF_CHAIN");
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [signUrl, setSignUrl] = useState<string | null>(null);
  const [activeInvestmentId, setActiveInvestmentId] = useState<string | null>(
    null,
  );
  const activeInvestmentIdRef = useRef<string | null>(null);
  const signerIframeRef = useRef<HTMLIFrameElement | null>(null);
  const txCompletedRef = useRef(false);
  const mountedRef = useRef(true);

  const { userWalletAddress } = useAppWallet();

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    setAmount(min);
    setErrorMsg(null);
    setStatusNote(null);
    txCompletedRef.current = false;
    activeInvestmentIdRef.current = null;
    setActiveInvestmentId(null);
  }, [min, productId]);

  const setTrackedInvestmentId = useCallback((id: string | null) => {
    activeInvestmentIdRef.current = id;
    if (mountedRef.current) {
      setActiveInvestmentId(id);
    }
  }, []);

  const isTrancheReady =
    isTokenized && (!offeringStatus || offeringStatus === "ACTIVE");

  const exceedsInternalBalance = settlementMode === "OFF_CHAIN" && amount > max;

  const isInvalid =
    !isTrancheReady ||
    amount < min ||
    exceedsInternalBalance ||
    Number.isNaN(amount);

  const releaseAbandonedIntent = useCallback(
    async (investmentId: string | null, reason: string) => {
      if (!investmentId || txCompletedRef.current) return;
      try {
        await investApi.failInvestmentIntent(investmentId, reason);
      } catch (err) {
        console.warn("Failed to release abandoned intent:", err);
      }
    },
    [],
  );

  const waitForOffChainSettlement = useCallback(
    async (investmentId: string, initialStatus?: string) => {
      let currentStatus = String(initialStatus || "").toUpperCase();
      if (!PENDING_STATUSES.has(currentStatus)) {
        return currentStatus;
      }

      const maxPolls = 6;
      for (let attempt = 0; attempt < maxPolls; attempt++) {
        if (!mountedRef.current) break;
        setStatusNote(
          `Settling off-chain allocation (${attempt + 1}/${maxPolls})...`,
        );
        await new Promise((resolve) => setTimeout(resolve, 750));

        try {
          const latest = await investApi.checkInvestmentStatus(investmentId);
          currentStatus = String(
            latest?.status || latest?.investment?.status || currentStatus,
          ).toUpperCase();
          if (!PENDING_STATUSES.has(currentStatus)) {
            break;
          }
        } catch (err) {
          console.warn("Status poll notice:", err);
          break;
        }
      }

      return currentStatus;
    },
    [],
  );

  useEffect(() => {
    const handleMessage = async (event: MessageEvent) => {
      if (
        typeof window !== "undefined" &&
        event.origin !== window.location.origin
      ) {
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

        if (data.type === "TX_SUCCESS" && data.txHash) {
          const invId = activeInvestmentIdRef.current || data.investmentId;
          const txHash = data.txHash;
          txCompletedRef.current = true;

          if (invId) {
            try {
              const verifyRes = await investApi.submitOnChainTxHash(
                invId,
                txHash,
              );
              if (verifyRes?.status === "FAILED") {
                if (mountedRef.current) {
                  setSignUrl(null);
                  setIsProcessing(false);
                  setStatusNote(null);
                  setErrorMsg(
                    verifyRes?.reason ||
                      "On-chain transaction failed verification.",
                  );
                }
                setTrackedInvestmentId(null);
                return;
              }
            } catch (err) {
              console.warn("⚠️ Tx verification notice:", err);
            }
          }

          if (mountedRef.current) {
            setSignUrl(null);
            setIsProcessing(false);
            setStatusNote(null);
          }
          setTrackedInvestmentId(null);
          onConfirm(amount, "ON_CHAIN", invId || undefined);
          router.push("/investor/portfolio");
        } else if (data.type === "TX_FAILED") {
          const reason = data.error || "Transaction was rejected or failed.";
          const invId =
            activeInvestmentIdRef.current || data.investmentId || null;
          if (mountedRef.current) {
            setSignUrl(null);
            setIsProcessing(false);
            setStatusNote(null);
            setErrorMsg(reason);
          }
          setTrackedInvestmentId(null);
          await releaseAbandonedIntent(invId, reason);
        }
      } catch {
        // Ignore non-JSON postMessages
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [
    amount,
    onConfirm,
    releaseAbandonedIntent,
    router,
    setTrackedInvestmentId,
  ]);

  const handleCloseSigner = async () => {
    const invId = activeInvestmentIdRef.current;
    if (mountedRef.current) {
      setSignUrl(null);
      setIsProcessing(false);
      setStatusNote(null);
    }
    setTrackedInvestmentId(null);
    await releaseAbandonedIntent(
      invId,
      "Signing overlay closed before transaction completion.",
    );
  };

  const handleAction = async () => {
    if (!isTrancheReady) {
      setErrorMsg(
        "This investment tranche is not yet tokenized or active for investment.",
      );
      return;
    }

    setErrorMsg(null);
    setStatusNote(null);
    setIsProcessing(true);
    txCompletedRef.current = false;

    let createdIntentId: string | null = null;

    try {
      if (settlementMode === "ON_CHAIN") {
        if (!userWalletAddress) {
          throw new Error(
            "Connected Privy wallet address is required for on-chain settlement.",
          );
        }

        const intentData = await investApi.createInvestmentIntent(
          assetId,
          amount,
          "ON_CHAIN",
          userWalletAddress,
          productId,
        );

        const investmentId = intentData.investmentId || intentData.id;
        createdIntentId = investmentId;
        setTrackedInvestmentId(investmentId);

        const tokenRes = await api.get("/auth/privy-token", {
          withCredentials: true,
        });
        const token = tokenRes.data?.privyCustomToken || tokenRes.data?.token;

        if (!token) {
          throw new Error("Failed to authenticate secure signing session.");
        }

        const payloadData = {
          approvalPayload: intentData.approvalPayload || null,
          txPayload: intentData.txPayload,
          expectedStablecoinAddress: intentData.expectedStablecoinAddress,
          expectedStablecoinAmount: intentData.expectedStablecoinAmount,
          expectedVaultAddress: intentData.txPayload?.to,
        };

        const payload = encodeURIComponent(JSON.stringify(payloadData));
        const expectedWallet = userWalletAddress || "";

        let url = `/auth/sign?payload=${payload}&investmentId=${encodeURIComponent(
          investmentId,
        )}&autoAuth=true`;

        if (expectedWallet) {
          url += `&walletAddress=${encodeURIComponent(expectedWallet)}`;
        }
        if (token) {
          url += `&token=${encodeURIComponent(token)}`;
        }

        if (mountedRef.current) {
          setSignUrl(url);
          setIsProcessing(false);
          setStatusNote(null);
        }
      } else {
        const transactionId =
          typeof crypto !== "undefined" &&
          typeof crypto.randomUUID === "function"
            ? crypto.randomUUID()
            : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
                const r = (Math.random() * 16) | 0;
                const v = c === "x" ? r : (r & 0x3) | 0x8;
                return v.toString(16);
              });

        setStatusNote("Submitting off-chain investment...");
        const data = await investApi.submitOffChainInvestment(
          assetId,
          amount,
          transactionId,
          productId,
        );

        const investmentId = data?.id || data?.investmentId;
        if (investmentId) {
          await waitForOffChainSettlement(investmentId, data?.status);
        }

        if (mountedRef.current) {
          setIsProcessing(false);
          setStatusNote(null);
        }
        onConfirm(amount, "OFF_CHAIN", investmentId);
        router.push("/investor/portfolio");
      }
    } catch (err: any) {
      const message =
        err?.response?.data?.message ||
        err?.message ||
        "Transaction execution failed or was rejected.";

      if (settlementMode === "ON_CHAIN" && createdIntentId) {
        await releaseAbandonedIntent(createdIntentId, message);
        setTrackedInvestmentId(null);
      }

      if (mountedRef.current) {
        setIsProcessing(false);
        setStatusNote(null);
        setErrorMsg(message);
      }
    }
  };

  return (
    <>
      <div className={styles.modalOverlay}>
        <div className={styles.modalPanel}>
          <h3 className={styles.modalTitle}>Confirm Investment</h3>
          {productName && (
            <p
              style={{
                fontSize: "12px",
                color: "#475569",
                marginTop: "-8px",
                marginBottom: "14px",
                fontWeight: 600,
              }}
            >
              Tranche: {productName}
            </p>
          )}

          <div style={{ marginBottom: "16px" }}>
            <label
              style={{
                fontSize: "12px",
                color: "#64748b",
                display: "block",
                marginBottom: "8px",
                fontWeight: 600,
              }}
            >
              Select Settlement Route
            </label>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "10px",
              }}
            >
              <div
                onClick={() => {
                  setSettlementMode("OFF_CHAIN");
                  setErrorMsg(null);
                }}
                style={{
                  background:
                    settlementMode === "OFF_CHAIN" ? "#ecfdf5" : "#f8fafc",
                  border: `2px solid ${
                    settlementMode === "OFF_CHAIN" ? "#059669" : "#e2e8f0"
                  }`,
                  borderRadius: "12px",
                  padding: "12px",
                  cursor: "pointer",
                }}
              >
                <Wallet
                  size={16}
                  color={settlementMode === "OFF_CHAIN" ? "#059669" : "#64748b"}
                  style={{ marginBottom: "4px" }}
                />
                <div
                  style={{
                    fontSize: "12px",
                    fontWeight: "800",
                    color: "#0f172a",
                  }}
                >
                  Internal Wallet
                </div>
                <div
                  style={{
                    fontSize: "10px",
                    color: "#64748b",
                    fontWeight: 500,
                  }}
                >
                  Instant off-chain escrow
                </div>
              </div>

              <div
                onClick={() => {
                  setSettlementMode("ON_CHAIN");
                  setErrorMsg(null);
                }}
                style={{
                  background:
                    settlementMode === "ON_CHAIN" ? "#ecfdf5" : "#f8fafc",
                  border: `2px solid ${
                    settlementMode === "ON_CHAIN" ? "#059669" : "#e2e8f0"
                  }`,
                  borderRadius: "12px",
                  padding: "12px",
                  cursor: "pointer",
                }}
              >
                <Cpu
                  size={16}
                  color={settlementMode === "ON_CHAIN" ? "#059669" : "#64748b"}
                  style={{ marginBottom: "4px" }}
                />
                <div
                  style={{
                    fontSize: "12px",
                    fontWeight: "800",
                    color: "#0f172a",
                  }}
                >
                  Web3 On-Chain
                </div>
                <div
                  style={{
                    fontSize: "10px",
                    color: "#64748b",
                    fontWeight: 500,
                  }}
                >
                  Privy Vault Settlement
                </div>
              </div>
            </div>
          </div>

          <div className={styles.modalField}>
            <label>Amount (SAR)</label>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
              style={{ borderColor: isInvalid ? "#ef4444" : "#059669" }}
            />
            {!isTrancheReady && (
              <p
                style={{
                  color: "#dc2626",
                  fontSize: "12px",
                  marginTop: "4px",
                  fontWeight: 600,
                }}
              >
                Tranche is not tokenized or active yet.
              </p>
            )}
            {exceedsInternalBalance && (
              <p
                style={{
                  color: "#ef4444",
                  fontSize: "12px",
                  marginTop: "4px",
                  fontWeight: 600,
                }}
              >
                Exceeds available balance
              </p>
            )}
            {statusNote && !errorMsg && (
              <p
                style={{
                  color: "#047857",
                  fontSize: "12px",
                  marginTop: "4px",
                  fontWeight: 600,
                }}
              >
                {statusNote}
              </p>
            )}
            {errorMsg && (
              <p
                style={{
                  color: "#ef4444",
                  fontSize: "12px",
                  marginTop: "4px",
                  fontWeight: 600,
                }}
              >
                {errorMsg}
              </p>
            )}
          </div>

          <div className={styles.modalActions}>
            <button
              className={styles.btnCancel}
              onClick={onClose}
              disabled={isProcessing || Boolean(signUrl)}
            >
              Cancel
            </button>
            <button
              className={styles.btnConfirm}
              disabled={isInvalid || isProcessing || Boolean(signUrl)}
              onClick={handleAction}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
              }}
            >
              {isProcessing && <Loader2 size={14} className="animate-spin" />}
              {isProcessing
                ? statusNote || "Preparing Intent..."
                : settlementMode === "ON_CHAIN"
                  ? "Sign On-Chain Vault Tx"
                  : "Confirm & Invest"}
            </button>
          </div>
        </div>
      </div>

      {signUrl && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 99999,
            backgroundColor: "rgba(15, 23, 42, 0.75)",
            backdropFilter: "blur(8px)",
            WebkitBackdropFilter: "blur(8px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: "460px",
              height: "640px",
              backgroundColor: "#ffffff",
              borderRadius: "24px",
              border: "1px solid #e2e8f0",
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
              position: "relative",
              fontFamily: "Plus Jakarta Sans, sans-serif",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "16px 20px",
                borderBottom: "1px solid #f1f5f9",
                backgroundColor: "#f8fafc",
              }}
            >
              <div
                style={{ display: "flex", alignItems: "center", gap: "8px" }}
              >
                <span
                  style={{
                    width: "8px",
                    height: "8px",
                    borderRadius: "50%",
                    backgroundColor: "#059669",
                    boxShadow: "0 0 8px rgba(5, 150, 105, 0.5)",
                  }}
                />
                <ShieldCheck size={14} color="#059669" />
                <span
                  style={{
                    color: "#0f172a",
                    fontSize: "11px",
                    fontWeight: "800",
                    letterSpacing: "0.5px",
                    textTransform: "uppercase",
                  }}
                >
                  Secure Enclave Signer
                </span>
              </div>

              <button
                onClick={handleCloseSigner}
                style={{
                  background: "#ffffff",
                  border: "1px solid #cbd5e1",
                  color: "#475569",
                  padding: "5px 10px",
                  borderRadius: "8px",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "4px",
                  fontSize: "12px",
                  fontWeight: "700",
                  transition: "all 0.2s ease",
                }}
              >
                <X size={14} /> Close
              </button>
            </div>

            <iframe
              ref={signerIframeRef}
              src={signUrl}
              style={{
                flex: 1,
                border: "none",
                width: "100%",
                height: "100%",
                backgroundColor: "#ffffff",
              }}
              title="Secure Transaction Signer"
            />
          </div>
        </div>
      )}
    </>
  );
}
