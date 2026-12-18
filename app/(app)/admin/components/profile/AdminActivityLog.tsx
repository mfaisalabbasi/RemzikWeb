"use client";
import { useEffect, useState } from "react";
import styles from "./profile.module.css";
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

export const AdminActivityLog = () => {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const fetchLogs = async () => {
      try {
        const apiUrl = await getApiUrl();
        const res = await fetch(`${apiUrl}/admin/my-activity`, {
          credentials: "include",
        });
        const data = await res.json();
        if (active) {
          setLogs(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        console.error("Audit fetch failed:", err);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchLogs();

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className={styles.card}>
      <h3 className={styles.cardTitle}>Recent Actions</h3>
      <div className={styles.logList}>
        {loading ? (
          <p>Loading ledger...</p>
        ) : logs.length === 0 ? (
          <p>No actions found in audit trail.</p>
        ) : (
          logs.map((log: any) => (
            <div key={log.id} className={styles.logItem}>
              <p className={styles.logAction}>
                <strong>{log.action.replace(/_/g, " ")}</strong>
                {log.reason && <span> — {log.reason}</span>}
              </p>
              <span className={styles.logTime}>
                {new Date(log.createdAt).toLocaleString()}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
