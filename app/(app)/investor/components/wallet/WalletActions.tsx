"use client";
import { useState, useEffect, useRef } from "react";
import styles from "./Wallet.module.css";
import { useAlert } from "@/app/integrations/Alert/AlertContext";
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

interface WalletActionsProps {
  onRefresh: () => void;
}

export default function WalletActions({ onRefresh }: WalletActionsProps) {
  const [loading, setLoading] = useState(false);
  const { showAlert } = useAlert();
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeRef = useRef(true);

  useEffect(() => {
    activeRef.current = true;
    return () => {
      activeRef.current = false;
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleDummyDeposit = async () => {
    setLoading(true);
    try {
      const apiUrl = await getApiUrl();
      const res = await fetch(`${apiUrl}/wallet/dummy-topup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: 5000 }),
        credentials: "include",
      });

      if (!res.ok) throw new Error("Deposit failed");

      showAlert("success", "5,000 SAR has been added to your Remzik wallet!");

      timerRef.current = setTimeout(() => {
        if (activeRef.current) onRefresh();
      }, 500);
    } catch {
      if (activeRef.current) {
        showAlert("error", "Failed to deposit funds.");
      }
    } finally {
      if (activeRef.current) setLoading(false);
    }
  };

  return (
    <div className={styles.actions}>
      <button
        className={styles.primary}
        onClick={handleDummyDeposit}
        disabled={loading}
      >
        {loading ? "Processing..." : "+ Deposit (Demo 5k SAR)"}
      </button>
      <button
        className={styles.secondary}
        onClick={() => showAlert("error", "Withdrawal feature coming soon!")}
      >
        Withdraw Funds
      </button>
    </div>
  );
}
