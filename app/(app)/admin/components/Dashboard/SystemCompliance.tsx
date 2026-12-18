"use client";

import React, { useEffect, useState } from "react";
import { ShieldCheck, AlertTriangle } from "lucide-react";
import styles from "./Dashbaord.module.css";
import { getComplianceStatus } from "@/app/integrations/api/admin";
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

export const SystemCompliance = () => {
  const [data, setData] = useState({
    regulatoryHealth: "OPTIMAL",
    lastAuditDate: null,
  });
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadCompliance() {
      try {
        const result = await getComplianceStatus();
        if (active) setData(result);
      } catch (error) {
        console.error("Compliance fetch error:", error);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadCompliance();
    return () => {
      active = false;
    };
  }, []);

  const handleDownloadReport = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      const apiUrl = await getApiUrl();
      window.open(
        `${apiUrl}/admin/audit/export`,
        "_blank",
        "noopener,noreferrer",
      );
    } finally {
      setExporting(false);
    }
  };

  const formatDate = (date: string | null) => {
    if (!date) return "No records";
    return new Date(date).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const getStatusColor = (status: string) => {
    if (status === "OPTIMAL") return "#059669";
    if (status === "WARNING") return "#f59e0b";
    return "#dc2626";
  };

  return (
    <div className={styles.sectionContainer}>
      <h3
        style={{ fontSize: "0.9rem", marginBottom: "1rem", color: "#64748b" }}
      >
        SYSTEM COMPLIANCE
      </h3>

      <div className={styles.dataRow}>
        <span style={{ fontWeight: 600 }}>Regulatory Health</span>
        <span
          style={{
            color: getStatusColor(data.regulatoryHealth),
            fontWeight: 700,
            display: "flex",
            alignItems: "center",
            gap: "4px",
          }}
        >
          {data.regulatoryHealth}
          {data.regulatoryHealth === "OPTIMAL" ? (
            <ShieldCheck size={14} />
          ) : (
            <AlertTriangle size={14} />
          )}
        </span>
      </div>

      <div className={styles.dataRow}>
        <span style={{ fontWeight: 600 }}>Last Audit Action</span>
        <span style={{ fontSize: "0.8rem", color: "#475569" }}>
          {loading ? "Checking..." : formatDate(data.lastAuditDate)}
        </span>
      </div>

      <div style={{ marginTop: "1rem" }}>
        <button
          className={styles.btnAction}
          style={{ width: "100%" }}
          disabled={exporting}
          onClick={handleDownloadReport}
        >
          {exporting ? "Preparing Report..." : "Download Audit Report"}
        </button>
      </div>
    </div>
  );
};
