"use client";
import React, { useEffect, useState } from "react";
import styles from "./assets.module.css";
import { ClipboardList, User } from "lucide-react";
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

export const AuditLogDisplay = ({ assetId }: { assetId: string }) => {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const fetchLogs = async () => {
      try {
        const apiUrl = await getApiUrl();
        const url = `${apiUrl}/audit/target/${assetId}`;
        const res = await fetch(url, { credentials: "include" });

        if (!res.ok) {
          const errorText = await res.text();
          console.error("❌ Backend Error Response:", errorText);
          throw new Error(`Server responded with ${res.status}`);
        }

        const data = await res.json();
        if (active) setLogs(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error("🛑 Fetch Operation Failed:", err);
      } finally {
        if (active) setLoading(false);
      }
    };

    if (assetId) {
      fetchLogs();
    } else {
      setLoading(false);
    }

    return () => {
      active = false;
    };
  }, [assetId]);

  return (
    <div className={styles.card} style={{ flex: 2 }}>
      <div className={styles.cardHeaderInline}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <ClipboardList size={18} color="#64748b" />
          <h3 className={styles.cardTitle}>System Audit Trail</h3>
        </div>
        <span className={styles.auditBadge}>SECURE LEDGER</span>
      </div>

      <div className={styles.tableContainer}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Timestamp</th>
              <th>Action</th>
              <th>Admin Hash</th>
              <th>Reason</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td
                  colSpan={4}
                  style={{ textAlign: "center", padding: "1rem" }}
                >
                  Reading Ledger...
                </td>
              </tr>
            ) : logs.length > 0 ? (
              logs.map((log) => (
                <tr key={log.id}>
                  <td className={styles.timestampCell}>
                    {new Date(log.createdAt).toLocaleDateString()}{" "}
                    {new Date(log.createdAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </td>
                  <td>
                    <span className={styles.actionTag}>{log.action}</span>
                  </td>
                  <td>
                    <div className={styles.adminCell}>
                      <User size={12} /> {log.adminId.slice(0, 8)}...
                    </div>
                  </td>
                  <td style={{ fontSize: "0.75rem", color: "#64748b" }}>
                    {log.reason || "System Verified"}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan={4}
                  style={{
                    textAlign: "center",
                    padding: "2rem",
                    color: "#94a3b8",
                  }}
                >
                  No activity found for this asset.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
