"use client";
import React, { useEffect, useState } from "react";
import styles from "./assets.module.css";
import { BarChart3, ArrowUpRight, Zap, RefreshCw } from "lucide-react";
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

interface SecondaryMetricsProps {
  assetId: string;
}

export const SecondaryMarketMetrics = ({ assetId }: SecondaryMetricsProps) => {
  const [metrics, setMetrics] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const fetchSecondaryData = async () => {
      try {
        const apiUrl = await getApiUrl();
        const res = await fetch(`${apiUrl}/secondary/stats/${assetId}`, {
          credentials: "include",
        });
        const data = await res.json();
        if (active) setMetrics(data);
      } catch (err) {
        console.error("Secondary Market Fetch Error:", err);
      } finally {
        if (active) setLoading(false);
      }
    };

    if (assetId) {
      fetchSecondaryData();
    } else {
      setLoading(false);
    }

    return () => {
      active = false;
    };
  }, [assetId]);

  return (
    <div className={styles.card}>
      <div className={styles.cardHeaderInline}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <BarChart3 size={18} color="#8b5cf6" />
          <h3 className={styles.cardTitle}>Secondary Market</h3>
        </div>
        <div className={styles.activeBadge}>
          <Zap size={10} fill="#8b5cf6" /> TRADING
        </div>
      </div>

      {loading ? (
        <div className={styles.loadingCenter}>
          <RefreshCw size={20} className={styles.spin} />
        </div>
      ) : (
        <div className={styles.metricsGrid}>
          <div className={styles.metricItem}>
            <span className={styles.metricLabel}>Floor Price</span>
            <div className={styles.metricValue}>
              {metrics?.floorPrice || "1,250"} <small>SAR</small>
            </div>
            <span className={styles.metricTrend}>
              <ArrowUpRight size={12} /> +2.4%
            </span>
          </div>

          <div className={styles.metricItem}>
            <span className={styles.metricLabel}>24h Volume</span>
            <div className={styles.metricValue}>
              {metrics?.volume24h?.toLocaleString() || "450,000"}{" "}
              <small>SAR</small>
            </div>
          </div>

          <div className={styles.metricItem}>
            <span className={styles.metricLabel}>Liquidity Depth</span>
            <div className={styles.liquidityBar}>
              <div
                className={styles.liquidityFill}
                style={{ width: "75%" }}
              ></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
