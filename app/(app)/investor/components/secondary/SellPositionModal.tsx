"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { TradeInput, MarketPosition } from "./types";
import styles from "./secondary.module.css";
import { ethers } from "ethers";
import { Loader2, X, ShieldCheck } from "lucide-react";
import api from "@/app/integrations/lib/axios";
import { useAppWallet } from "@/app/integrations/context/WalletContext";
import { resolveRuntimeConfig } from "../../../../integrations/lib/runtime-config";

const DEFAULT_CHAIN_ID = Number(
  process.env.NEXT_PUBLIC_LOCAL_CHAIN_ID ||
    process.env.NEXT_PUBLIC_TARGET_CHAIN_ID ||
    31337,
);

const DEFAULT_MARKETPLACE_ADDRESS =
  process.env.NEXT_PUBLIC_LOCAL_MARKETPLACE_ADDRESS ||
  process.env.NEXT_PUBLIC_MARKETPLACE_ADDRESS ||
  "0xA51c1fc2f0D1a1b8494Ed1FE312d7C3a78Ed91C0";

const DEFAULT_STABLECOIN_ADDRESS =
  process.env.NEXT_PUBLIC_LOCAL_STABLECOIN_ADDRESS ||
  process.env.NEXT_PUBLIC_STABLECOIN_ADDRESS ||
  "0x5FbDB2315678afecb367f032d93F642f64180aa3";

const TOKEN_DECIMALS = 18;
const PAYMENT_DECIMALS = 6;

async function getListingRuntimeConfig(): Promise<{
  chainId: number;
  marketplaceAddress: string;
  stablecoinAddress: string;
}> {
  try {
    const cfg = await resolveRuntimeConfig();
    return {
      chainId: Number(cfg.chainId || DEFAULT_CHAIN_ID),
      marketplaceAddress:
        cfg.contracts?.marketplace || DEFAULT_MARKETPLACE_ADDRESS,
      stablecoinAddress:
        cfg.contracts?.stablecoin || DEFAULT_STABLECOIN_ADDRESS,
    };
  } catch {
    return {
      chainId: DEFAULT_CHAIN_ID,
      marketplaceAddress: DEFAULT_MARKETPLACE_ADDRESS,
      stablecoinAddress: DEFAULT_STABLECOIN_ADDRESS,
    };
  }
}

type TrancheAwarePosition = MarketPosition & {
  reservedUnits?: number;
  availableUnits?: number;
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
  tokenAddress?: string;
  onClose: () => void;
  onSell?: (trade: TradeInput) => void;
  onSuccess?: () => Promise<void> | void;
}

const isValidEvmAddress = (address?: string | null): boolean =>
  Boolean(address && /^0x[a-fA-F0-9]{40}$/.test(address.trim()));

export default function SellPositionModal({
  position,
  tokenAddress,
  onClose,
  onSell,
  onSuccess,
}: Props) {
  const quantityOwned = Math.max(0, Number(position.quantity ?? 0));
  const reserved = Math.max(0, Number(position.reservedUnits ?? 0));
  const available =
    typeof position.availableUnits === "number"
      ? Math.max(0, Number(position.availableUnits))
      : Math.max(0, quantityOwned - reserved);

  const resolvedProductId =
    position.productId || position.product?.id || undefined;
  const resolvedTrancheName =
    position.productName || position.product?.productName || null;
  const resolvedTokenAddress = useMemo(() => {
    const candidate =
      position.product?.tokenAddress || position.tokenAddress || tokenAddress;
    return candidate ? candidate.trim() : "";
  }, [position.product?.tokenAddress, position.tokenAddress, tokenAddress]);

  const [quantity, setQuantity] = useState<number>(() =>
    available > 0 ? 1 : 0,
  );
  const [price, setPrice] = useState<number>(
    position?.currentPrice ?? position?.product?.unitPrice ?? 0,
  );
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [signUrl, setSignUrl] = useState<string | null>(null);
  const [activeListingId, setActiveListingId] = useState<string | null>(null);
  const signerIframeRef = useRef<HTMLIFrameElement | null>(null);
  const activeListingIdRef = useRef<string | null>(null);
  const handledTxHashRef = useRef<string | null>(null);
  const latestCallbacksRef = useRef({
    onClose,
    onSell,
    onSuccess,
    quantity,
    price,
    activeListingId,
  });

  latestCallbacksRef.current = {
    onClose,
    onSell,
    onSuccess,
    quantity,
    price,
    activeListingId,
  };

  const { userWalletAddress } = useAppWallet();

  useEffect(() => {
    setQuantity(available > 0 ? 1 : 0);
    setErrorMsg(null);
  }, [available, position.id]);

  useEffect(() => {
    let active = true;

    const handleMessage = async (event: MessageEvent) => {
      if (!active) return;
      if (
        typeof window !== "undefined" &&
        event.origin &&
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
          const txHash = String(data.txHash);
          if (handledTxHashRef.current === txHash) return;
          handledTxHashRef.current = txHash;

          const {
            onClose: closeModal,
            onSell: emitSell,
            onSuccess: refreshMarket,
            quantity: qty,
            price: unitPrice,
            activeListingId: stateListingId,
          } = latestCallbacksRef.current;

          const lId =
            activeListingIdRef.current || stateListingId || data.listingId;

          setSignUrl(null);
          setIsProcessing(false);
          setActiveListingId(null);
          activeListingIdRef.current = null;

          emitSell?.({
            assetId: position.assetId,
            productId: resolvedProductId,
            type: "sell",
            quantity: qty,
            price: unitPrice,
          } as TradeInput);

          closeModal();

          if (lId) {
            try {
              await api.post("/secondary-market/listings/confirm", {
                listingId: lId,
                txHash,
              });
            } catch (err) {
              console.warn("Secondary listing confirm notice:", err);
            }
          }

          await refreshMarket?.();
        } else if (data.type === "TX_FAILED") {
          if (!active) return;
          setSignUrl(null);
          setIsProcessing(false);
          setActiveListingId(null);
          activeListingIdRef.current = null;
          setErrorMsg(data.error || "Transaction was rejected or failed.");
        }
      } catch {
        // Ignore non-JSON messages
      }
    };

    window.addEventListener("message", handleMessage);
    return () => {
      active = false;
      window.removeEventListener("message", handleMessage);
    };
  }, [position.assetId, resolvedProductId]);

  const handleCreateListing = async () => {
    if (available <= 0) {
      setErrorMsg(
        `No units available to list. You own ${quantityOwned}, and ${reserved} are already listed or pending.`,
      );
      return;
    }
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
      const { chainId, marketplaceAddress, stablecoinAddress } =
        await getListingRuntimeConfig();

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
      activeListingIdRef.current = listingId;
      handledTxHashRef.current = null;
      setActiveListingId(listingId);

      const tokenRes = await api.get("/auth/privy-token", {
        withCredentials: true,
      });
      const token = tokenRes.data?.privyCustomToken || tokenRes.data?.token;

      if (!token) {
        throw new Error("Failed to authenticate secure signing session.");
      }

      const unitsWei = ethers.parseUnits(String(quantity), TOKEN_DECIMALS);
      const pricePerUnit6Dec = ethers.parseUnits(
        Number(price).toFixed(PAYMENT_DECIMALS),
        PAYMENT_DECIMALS,
      );

      const erc20Interface = new ethers.Interface([
        "function approve(address spender, uint256 amount) external returns (bool)",
      ]);
      const approvalData = erc20Interface.encodeFunctionData("approve", [
        marketplaceAddress,
        unitsWei,
      ]);

      const marketInterface = new ethers.Interface([
        "function createListing(string calldata listingId, address token, address paymentToken, uint256 amount, uint256 pricePerUnit) external",
      ]);

      const txData = marketInterface.encodeFunctionData("createListing", [
        listingId,
        resolvedTokenAddress,
        stablecoinAddress,
        unitsWei,
        pricePerUnit6Dec,
      ]);

      const payload = {
        approvalPayload: {
          to: resolvedTokenAddress,
          data: approvalData,
        },
        txPayload: {
          to: marketplaceAddress,
          data: txData,
          chainId,
        },
        expectedStablecoinAddress: resolvedTokenAddress,
        expectedStablecoinAmount: unitsWei.toString(),
        expectedVaultAddress: marketplaceAddress,
      };

      const encodedPayload = encodeURIComponent(JSON.stringify(payload));
      const expectedWallet = userWalletAddress || "";

      let url = `/auth/sign?payload=${encodedPayload}&listingId=${encodeURIComponent(
        listingId,
      )}&autoAuth=true`;

      if (expectedWallet) {
        url += `&walletAddress=${encodeURIComponent(expectedWallet)}`;
      }
      if (token) {
        url += `&token=${encodeURIComponent(token)}`;
      }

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

  const isSubmitDisabled =
    isProcessing || available <= 0 || quantity <= 0 || quantity > available;

  return (
    <>
      {!signUrl && (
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
                min={available > 0 ? 1 : 0}
                max={available}
                disabled={available <= 0}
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

            {available <= 0 && (
              <p
                style={{
                  color: "#d97706",
                  fontSize: "12px",
                  marginTop: "8px",
                  fontWeight: 600,
                }}
              >
                All {quantityOwned} units in this tranche are currently listed
                or pending.
              </p>
            )}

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
                disabled={isSubmitDisabled}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                }}
              >
                {isProcessing && <Loader2 size={14} className="animate-spin" />}
                {isProcessing
                  ? "Preparing..."
                  : available <= 0
                    ? "Unavailable"
                    : "List On-Chain"}
              </button>
            </div>
          </div>
        </div>
      )}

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
                onClick={() => {
                  setSignUrl(null);
                  setIsProcessing(false);
                  setActiveListingId(null);
                  activeListingIdRef.current = null;
                }}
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
              title="Secondary Listing Signer"
            />
          </div>
        </div>
      )}
    </>
  );
}
