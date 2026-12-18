"use client";

import { useEffect, useState } from "react";
import styles from "../components/investors/Investor.module.css";
import { InvestorGrid } from "../components/investors/InvestorGrid";
import { resolveRuntimeConfig } from "../../../integrations/lib/runtime-config";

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

interface Investor {
  id: string;
  name: string;
  status: string;
  totalAum: number;
}

export default function InvestorsPage() {
  const [investors, setInvestors] = useState<Investor[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const fetchInvestors = async () => {
      try {
        const apiUrl = await getApiUrl();
        const response = await fetch(`${apiUrl}/admin/investors`, {
          credentials: "include",
        });
        const data = await response.json();

        if (active) {
          setInvestors(Array.isArray(data) ? data : []);
        }
      } catch (error) {
        console.error("Failed to load investors:", error);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchInvestors();

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="p-8 text-center" style={{ color: "#64748b" }}>
        Loading Remzik Investors...
      </div>
    );
  }

  return (
    <div className={styles.investorPage}>
      <h1
        style={{
          marginBottom: "1.5rem",
          fontWeight: 700,
          fontSize: "1.5rem",
          color: "#0f172a",
        }}
      >
        Investor Management
      </h1>
      <InvestorGrid initialData={investors} />
    </div>
  );
}
