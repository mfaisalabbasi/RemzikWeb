"use client";

import React, { useState, useEffect, useMemo } from "react";
import { TradeInput, MarketPosition } from "./types";
import styles from "./secondary.module.css";
import { ethers } from "ethers";
import { Loader2, X, ShieldCheck } from "lucide-react";
import api from "@/app/integrations/lib/axios";
import { useAppWallet } from "@/app/integrations/context/WalletContext";

const CONFIG = {
  MARKETPLACE_ADDRESS: process.env.NEXT_PUBLIC_MARKETPLACE_ADDRESS || "",
  STABLECOIN_ADDRESS: process.env.NEXT_PUBLIC_STABLECOIN_ADDRESS || "",
  TARGET_CHAIN_ID: Number(process.env.NEXT_PUBLIC_TARGET_CHAIN_ID || 31337),
};

type TrancheAwarePosition = MarketPosition & {
  reservedUnits?: number;
  productId?: string | null;
  productName?: string | null;
  tokenAddress?: string | null;
  product?: {
    id?: string;
    productName?: string;
    tokenAddress?: string | null;
    unitPrice?: number | null;
  } | null;
};

interface Props {
  position: TrancheAwarePosition;
  tokenAddress: string;
  onClose: () => void;
  onSell: (trade: TradeInput) => void;
}

const isValidEvmAddress = (address?: string | null): boolean =>
  Boolean(address && /^0x[a-fA-F0-9]{40}$/.test(address.trim()));

export default function SellPositionModal({
  position,
  tokenAddress,
  onClose,
  onSell,
}: Props) {
  const reserved = position.reservedUnits || 0;
  const available = position.quantity - reserved;

  const resolvedProductId =
    position.productId || position.product?.id || undefined;
  const resolvedTrancheName =
    position.productName || position.product?.productName || null;
  const resolvedTokenAddress = useMemo(() => {
    const candidate =
      position.product?.tokenAddress || position.tokenAddress || tokenAddress;
    return candidate ? candidate.trim() : "";
  }, [position.product?.tokenAddress, position.tokenAddress, tokenAddress]);

  const [quantity, setQuantity] = useState<number>(1);
  const [price, setPrice] = useState<number>(
    position?.currentPrice ?? position?.product?.unitPrice ?? 0,
  );
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // 🚀 Secure Enclave Iframe State
  const [signUrl, setSignUrl] = useState<string | null>(null);
  const [activeListingId, setActiveListingId] = useState<string | null>(null);

  const { userWalletAddress } = useAppWallet();

  // 🚀 Listen for postMessage from /auth/sign iframe
  useEffect(() => {
    const handleMessage = async (event: MessageEvent) => {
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
          const lId = activeListingId || data.listingId;
          const txHash = data.txHash;

          if (lId) {
            try {
              await api.post(`/secondary-market/listings/confirm`, {
                listingId: lId,
                txHash,
              });
            } catch (err) {
              console.warn("⚠️ Secondary listing confirm notice:", err);
            }
          }

          setSignUrl(null);
          setIsProcessing(false);
          onSell({
            assetId: position.assetId,
            productId: resolvedProductId,
            type: "sell",
            quantity,
            price,
          } as TradeInput);
          onClose();
        } else if (data.type === "TX_FAILED") {
          setSignUrl(null);
          setIsProcessing(false);
          setErrorMsg(data.error || "Transaction was rejected or failed.");
        }
      } catch {
        // Ignore non-JSON messages
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [
    activeListingId,
    onClose,
    onSell,
    position.assetId,
    resolvedProductId,
    price,
    quantity,
  ]);

  const handleCreateListing = async () => {
    if (quantity <= 0 || quantity > available) {
      setErrorMsg(
        `Invalid quantity. You have ${available} units available. (${reserved} already listed)`,
      );
      return;
    }
    if (price <= 0) {
      setErrorMsg("Please enter a valid price per unit greater than 0.");
      return;
    }
    if (!isValidEvmAddress(resolvedTokenAddress)) {
      setErrorMsg("Invalid tranche token contract address.");
      return;
    }

    setErrorMsg(null);
    setIsProcessing(true);

    try {
      // 1. PREPARE: Get Listing ID from Backend (scoped to tranche productId when available)
      const prepRes = await api.post("/secondary-market/listings/prepare", {
        assetId: position.assetId,
        ...(resolvedProductId ? { productId: resolvedProductId } : {}),
        unitsForSale: Number(quantity),
        pricePerUnit: Number(price),
      });

      const prepData = prepRes.data;
      const listingId = prepData?.listingId || prepData?.id;
      if (!listingId) {
        throw new Error("Failed to obtain listing ID from preparation intent.");
      }
      setActiveListingId(listingId);

      // 2. FETCH PRIVY CUSTOM TOKEN
      const tokenRes = await api.get("/auth/privy-token", {
        withCredentials: true,
      });
      const token = tokenRes.data?.privyCustomToken || tokenRes.data?.token;

      if (!token) {
        throw new Error("Failed to authenticate secure signing session.");
      }

      // 3. CONSTRUCT PAYLOAD
      const unitsToSellBigInt = BigInt(Math.floor(quantity));

      const erc20Interface = new ethers.Interface([
        "function approve(address spender, uint256 amount) external returns (bool)",
      ]);
      const approvalData = erc20Interface.encodeFunctionData("approve", [
        CONFIG.MARKETPLACE_ADDRESS,
        unitsToSellBigInt,
      ]);

      const marketInterface = new ethers.Interface([
        "function createListing(string calldata listingId, address token, address paymentToken, uint256 amount, uint256 pricePerUnit) external",
      ]);

      const txData = marketInterface.encodeFunctionData("createListing", [
        listingId,
        resolvedTokenAddress,
        CONFIG.STABLECOIN_ADDRESS,
        unitsToSellBigInt,
        ethers.parseUnits(price.toString(), 6),
      ]);

      const payload = {
        approvalPayload: {
          to: resolvedTokenAddress,
          data: approvalData,
        },
        txPayload: {
          to: CONFIG.MARKETPLACE_ADDRESS,
          data: txData,
          chainId: CONFIG.TARGET_CHAIN_ID,
        },
        expectedStablecoinAddress: resolvedTokenAddress,
        expectedStablecoinAmount: unitsToSellBigInt.toString(),
        expectedVaultAddress: CONFIG.MARKETPLACE_ADDRESS,
      };

      const encodedPayload = encodeURIComponent(JSON.stringify(payload));
      const expectedWallet = userWalletAddress || "";

      // 4. Construct URL with all required authentication parameters
      let url = `/auth/sign?payload=${encodedPayload}&listingId=${encodeURIComponent(
        listingId,
      )}&autoAuth=true`;

      if (expectedWallet) {
        url += `&walletAddress=${encodeURIComponent(expectedWallet)}`;
      }
      if (token) {
        url += `&token=${encodeURIComponent(token)}`;
      }

      // 5. Open embedded iframe modal
      setSignUrl(url);
      setIsProcessing(false);
    } catch (err: any) {
      setIsProcessing(false);
      setErrorMsg(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to prepare listing intent.",
      );
    }
  };

  return (
    <>
      <div className={styles.modalOverlay}>
        <div className={styles.modalPanel}>
          <div className={styles.modalTitle}>
            List {position.assetTitle}
            {resolvedTrancheName ? ` — ${resolvedTrancheName}` : ""}
          </div>

          <div className={styles.field}>
            <label>Quantity (Available: {available})</label>
            <input
              type="number"
              value={quantity}
              min={1}
              max={available}
              onChange={(e) => setQuantity(Number(e.target.value))}
            />
            {reserved > 0 && (
              <small className={styles.hint}>
                ({reserved} units already listed)
              </small>
            )}
          </div>

          <div className={styles.field}>
            <label>Price per unit (SAR)</label>
            <input
              type="number"
              value={price}
              min={0.01}
              step={0.01}
              onChange={(e) => setPrice(Number(e.target.value))}
            />
          </div>

          {errorMsg && (
            <p
              style={{
                color: "#ef4444",
                fontSize: "12px",
                marginTop: "8px",
                fontWeight: "600",
              }}
            >
              {errorMsg}
            </p>
          )}

          <div className={styles.modalActions}>
            <button
              className={styles.ctaGhost}
              onClick={onClose}
              disabled={isProcessing}
            >
              Cancel
            </button>
            <button
              className={styles.ctaPrimary}
              onClick={handleCreateListing}
              disabled={isProcessing}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
              }}
            >
              {isProcessing && <Loader2 size={14} className="animate-spin" />}
              {isProcessing ? "Preparing..." : "List On-Chain"}
            </button>
          </div>
        </div>
      </div>

      {/* Shared Institutional White/Emerald Secure Enclave Iframe Overlay */}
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
            {/* Modal Header Bar */}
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
                onClick={() => setSignUrl(null)}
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
              src={signUrl}
              style={{
                flex: 1,
                border: "none",
                width: "100%",
                height: "100%",
                backgroundColor: "#ffffff",
              }}
              title="Secondary Listing Signer"
            />
          </div>
        </div>
      )}
    </>
  );
}
