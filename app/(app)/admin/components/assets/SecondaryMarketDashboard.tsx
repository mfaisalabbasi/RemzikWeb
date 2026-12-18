"use client";
import React, { useEffect, useState } from "react";
import styles from "./assets.module.css";
import { Tag, History } from "lucide-react";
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

function normalizeArray(payload: any, keys: string[] = []): any[] {
  if (Array.isArray(payload)) return payload;
  if (payload && typeof payload === "object") {
    for (const key of keys) {
      if (Array.isArray(payload[key])) {
        return payload[key];
      }
    }
  }
  return [];
}

export const SecondaryMarketDashboard = ({ assetId }: { assetId: string }) => {
  const [listings, setListings] = useState<any[]>([]);
  const [trades, setTrades] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const fetchMarketData = async () => {
      setLoading(true);
      try {
        const apiUrl = await getApiUrl();
        const [listRes, tradeRes] = await Promise.all([
          fetch(`${apiUrl}/secondary-market/listings/asset/${assetId}`, {
            credentials: "include",
          }),
          fetch(`${apiUrl}/secondary-market/trade`, {
            credentials: "include",
          }),
        ]);

        const listData = listRes.ok ? await listRes.json() : [];
        const tradeData = tradeRes.ok ? await tradeRes.json() : [];

        if (!active) return;

        const safeListings = normalizeArray(listData, [
          "listings",
          "data",
          "items",
        ]);
        const safeTrades = normalizeArray(tradeData, [
          "trades",
          "data",
          "items",
        ]);

        setListings(safeListings);
        setTrades(
          safeTrades.filter(
            (t: any) =>
              String(t?.asset?.id ?? t?.assetId ?? "") === String(assetId),
          ),
        );
      } catch (err) {
        console.error("Secondary Market Sync Error:", err);
        if (active) {
          setListings([]);
          setTrades([]);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    if (assetId) {
      fetchMarketData();
    } else {
      setListings([]);
      setTrades([]);
      setLoading(false);
    }

    return () => {
      active = false;
    };
  }, [assetId]);

  return (
    <div className={styles.secondaryContainer}>
      <div className={styles.card}>
        <div className={styles.cardHeaderInline}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <Tag size={18} color="#8b5cf6" />
            <h3 className={styles.cardTitle}>Active Listings</h3>
          </div>
          <span className={styles.countBadge}>
            {loading ? "..." : `${listings.length} Open`}
          </span>
        </div>

        <div className={styles.tableContainer}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Seller</th>
                <th>Units</th>
                <th>Price/Unit</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={3} className={styles.emptyRow}>
                    Loading listings...
                  </td>
                </tr>
              ) : listings.length > 0 ? (
                listings.map((list, idx) => (
                  <tr key={list.id ?? idx}>
                    <td className={styles.idCell}>
                      ID:{" "}
                      {String(list.sellerId || list.seller?.id || "N/A").slice(
                        0,
                        5,
                      )}
                    </td>
                    <td className={styles.boldCell}>
                      {Number(list.unitsForSale || 0).toLocaleString()}
                    </td>
                    <td className={styles.priceCell}>
                      {Number(list.pricePerUnit || 0).toLocaleString()} SAR
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={3} className={styles.emptyRow}>
                    No active sell orders
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className={styles.card}>
        <div className={styles.cardHeaderInline}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <History size={18} color="#0ea5e9" />
            <h3 className={styles.cardTitle}>Recent Trades</h3>
          </div>
        </div>

        <div className={styles.tableContainer}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Units</th>
                <th>Total Value</th>
                <th>Time</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={3} className={styles.emptyRow}>
                    Loading trades...
                  </td>
                </tr>
              ) : trades.length > 0 ? (
                trades.map((trade, idx) => (
                  <tr key={trade.id ?? idx}>
                    <td>{Number(trade.units || 0).toLocaleString()}</td>
                    <td className={styles.boldCell}>
                      {Number(trade.totalPrice || 0).toLocaleString()} SAR
                    </td>
                    <td className={styles.timeCell}>
                      {trade.executedAt || trade.createdAt
                        ? new Date(
                            trade.executedAt || trade.createdAt,
                          ).toLocaleDateString()
                        : "—"}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={3} className={styles.emptyRow}>
                    No trades executed yet
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
