"use client";

import { useEffect, useState } from "react";
import styles from "./styles/PerformanceCards.module.css";
import { FiTrendingUp, FiUsers, FiDollarSign, FiLayers } from "react-icons/fi";
import { getPerformance } from "@/app/integrations/api/asset";
import Alert from "@/app/integrations/Alert/Alert";
import { formatCurrency } from "@/app/integrations/utils/currency";

interface Data {
  totalFunding: number;
  investors: number;
  avgROI: string;
  listings: number;
}

interface PerformanceCardsProps {
  currency?: string;
}

export default function PerformanceCards({
  currency = "SAR",
}: PerformanceCardsProps) {
  const [data, setData] = useState<Data | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;

    const fetchData = async () => {
      try {
        setLoading(true);
        const res = await getPerformance();
        if (mounted) {
          setData(res);
          setError("");
        }
      } catch (err: any) {
        if (!mounted) return;
        const status = err?.response?.status;
        if (status === 403 || status === 404) {
          setData(null);
          setError("");
        } else {
          setError(
            err?.response?.data?.message ||
              err?.message ||
              "Failed to load performance metrics",
          );
          console.error("Dashboard Sync Error:", err);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    fetchData();
    return () => {
      mounted = false;
    };
  }, []);

  const stats = [
    {
      title: "Total Funding",
      value: data
        ? formatCurrency(data.totalFunding, currency)
        : formatCurrency(0, currency),
      sub: "Across all assets",
      icon: <FiDollarSign size={20} />,
      color: "#16a34a",
    },
    {
      title: "Active Investors",
      value: data ? data.investors : "0",
      sub: "Participated",
      icon: <FiUsers size={20} />,
      color: "#2563eb",
    },
    {
      title: "Avg ROI",
      value: data ? `${data.avgROI}%` : "0%",
      sub: "Expected return",
      icon: <FiTrendingUp size={20} />,
      color: "#f59e0b",
    },
    {
      title: "Listings",
      value: data ? data.listings : "0",
      sub: "Live on Remzik",
      icon: <FiLayers size={20} />,
      color: "#db2777",
    },
  ];

  return (
    <>
      {error && (
        <Alert type="error" message={error} onClose={() => setError("")} />
      )}

      <div className={styles.cardGrid}>
        {stats.map((s, i) => (
          <div key={i} className={styles.card}>
            {loading && !data ? (
              <div className={styles.skeletonPulse} />
            ) : (
              <>
                <div
                  className={styles.iconWrapper}
                  style={{ backgroundColor: s.color + "22" }}
                >
                  <div style={{ color: s.color }}>{s.icon}</div>
                </div>
                <div className={styles.info}>
                  <span className={styles.title}>{s.title}</span>
                  <h2 className={styles.value}>{s.value}</h2>
                  <span className={styles.sub}>{s.sub}</span>
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </>
  );
}
