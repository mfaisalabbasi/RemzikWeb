"use client";

import { useEffect, useState } from "react";
import styles from "./styles/AssetFundingTable.module.css";
import {
  getFundingTable,
  getPartnerInvestmentProducts,
} from "@/app/integrations/api/asset";
import { formatCurrency } from "@/app/integrations/utils/currency";

function resolveTranche(row: any, productMap: Record<string, string>): string {
  const direct =
    row?.trancheName ||
    row?.productName ||
    row?.product?.productName ||
    row?.investmentProduct?.productName;
  if (typeof direct === "string" && direct.trim()) return direct.trim();

  const pid = row?.productId ?? row?.product?.id ?? row?.investmentProduct?.id;
  if (pid && productMap[String(pid)]) {
    return productMap[String(pid)];
  }
  return pid ? `Tranche (${String(pid).slice(0, 8)}…)` : "Asset-Level";
}

export default function AssetFundingTable({
  currency = "SAR",
}: {
  currency?: string;
}) {
  const [assets, setAssets] = useState<any[]>([]);
  const [productMap, setProductMap] = useState<Record<string, string>>({});

  useEffect(() => {
    let active = true;
    const fetchData = async () => {
      try {
        const [tableRes, productsRes] = await Promise.all([
          getFundingTable(),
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
        setAssets(Array.isArray(tableRes) ? tableRes : []);
      } catch (err) {
        console.error(err);
      }
    };

    fetchData();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <h4 className={styles.title}>Asset &amp; Tranche Funding Status</h4>
      </div>

      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Asset &amp; Tranche</th>
              <th>Target</th>
              <th>Confirmed Raised</th>
              <th>Investors</th>
              <th>Status</th>
            </tr>
          </thead>

          <tbody>
            {assets.length > 0 ? (
              assets.map((a, idx) => {
                const assetName = a.name || a.assetName || "Asset";
                const trancheLabel = resolveTranche(a, productMap);
                const target = Number(a.target ?? a.targetRaise ?? 0);
                const raised = Number(a.raised ?? a.raisedAmount ?? 0);
                const investors = a.investors ?? a.investorsCount ?? 0;
                const status = a.status || a.fundingStatus || "PENDING";
                const progress =
                  target > 0 ? Math.min((raised / target) * 100, 100) : 0;
                const rowCurrency = a.currency || currency;

                return (
                  <tr key={a.id || a.assetId || idx}>
                    <td className={styles.assetName}>
                      <div>{assetName}</div>
                      <div
                        style={{
                          fontSize: 11,
                          color: "#059669",
                          fontWeight: 600,
                        }}
                      >
                        {trancheLabel}
                      </div>
                    </td>
                    <td>{formatCurrency(target, rowCurrency)}</td>
                    <td>
                      <div className={styles.fundingCell}>
                        {formatCurrency(raised, rowCurrency)}
                        <div className={styles.progressBar}>
                          <div
                            className={styles.progressFill}
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td>{investors}</td>
                    <td>
                      <span className={styles.statusBadge}>{status}</span>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={5}>No data</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
