"use client";

import { useEffect, useState } from "react";
import styles from "./styles/RecentActivityFeed.module.css";
import { FiUser } from "react-icons/fi";
import {
  getPartnerInvestmentProducts,
  getRecentActivity,
} from "@/app/integrations/api/asset";
import { formatCurrency } from "@/app/integrations/utils/currency";

function resolveStatusLabel(rawStatus?: string): string {
  const s = String(rawStatus || "").toUpperCase();
  if (s === "CONFIRMED" || s === "COMPLETED" || s === "SETTLED") {
    return "Confirmed";
  }
  if (s === "FAILED" || s === "CANCELLED" || s === "REJECTED") {
    return "Failed / Cancelled";
  }
  return "Pending";
}

export default function RecentActivityFeed({
  currency = "SAR",
}: {
  currency?: string;
}) {
  const [activity, setActivity] = useState<any[]>([]);
  const [productMap, setProductMap] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const fetchActivity = async () => {
      try {
        const [actRes, productsRes] = await Promise.all([
          getRecentActivity(),
          getPartnerInvestmentProducts().catch(() => []),
        ]);
        if (!active) return;

        const products = Array.isArray(productsRes)
          ? productsRes
          : productsRes?.products || productsRes?.data || [];
        const map: Record<string, string> = {};
        for (const p of products) {
          const id = p?.id || p?.productId;
          const label = p?.productName || p?.offeringStructure;
          if (id && label) map[String(id)] = String(label).trim();
        }

        setProductMap(map);
        setActivity(Array.isArray(actRes) ? actRes : []);
      } catch (err) {
        console.error("Error fetching activity:", err);
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchActivity();
    return () => {
      active = false;
    };
  }, []);

  if (loading)
    return (
      <div className={styles.card}>
        <p>Loading activity...</p>
      </div>
    );

  return (
    <div className={styles.card}>
      <h4 className={styles.title}>Recent Investments</h4>

      {activity.length > 0 ? (
        activity.map((item, index) => {
          const statusLabel = resolveStatusLabel(item.status);
          const pid = item.productId ?? item.product?.id;
          const trancheName =
            item.trancheName ||
            item.productName ||
            item.product?.productName ||
            (pid ? productMap[String(pid)] || null : null);
          const itemCurrency = item.currency || currency;

          return (
            <div key={item.id || index} className={styles.row}>
              <div className={styles.left}>
                <div className={styles.avatar}>
                  <FiUser size={20} />
                </div>
                <div className={styles.investorInfo}>
                  <p className={styles.name}>
                    {item.investorName || "Investor"}
                  </p>
                  <span className={styles.asset}>
                    {item.assetName || "Property"}
                    {trancheName ? ` • ${trancheName}` : ""} &bull;{" "}
                    {statusLabel}
                  </span>
                </div>
              </div>

              <div className={styles.right}>
                <p className={styles.amount}>
                  {formatCurrency(item.amount || 0, itemCurrency)}
                </p>
                <span className={styles.time}>{item.date}</span>
              </div>
            </div>
          );
        })
      ) : (
        <p className={styles.noData}>No activity yet</p>
      )}
    </div>
  );
}
