"use client";

import styles from "./styles/InvestorsTable.module.css";
import { ChevronRight } from "lucide-react";

interface InvestorRow {
  id?: string;
  name: string;
  email?: string;
  asset: string;
  productId?: string | null;
  trancheName?: string | null;
  currency?: string;
  invested: number;
  ownership: string;
  kycStatus?: string;
  status: string;
}

interface InvestorsTableProps {
  investors: InvestorRow[];
  onSelect: (investor: InvestorRow) => void;
  defaultCurrency?: string;
}

function formatStatusLabel(status?: string): string {
  const s = String(status || "ACTIVE").toUpperCase();
  if (s === "PENDING" || s === "PROCESSING") return "Pending Settlement";
  if (s === "CONFIRMED" || s === "COMPLETED" || s === "SETTLED")
    return "Active";
  return status || "Active";
}

function formatKycLabel(kyc?: string): string {
  const k = String(kyc || "VERIFIED").toUpperCase();
  if (k === "APPROVED" || k === "VERIFIED" || k === "PASSED")
    return "KYC Verified";
  if (k === "PENDING" || k === "IN_REVIEW") return "KYC Pending";
  if (k === "REJECTED" || k === "FAILED") return "KYC Flagged";
  return kyc || "KYC Verified";
}

function getExactTrancheDisplay(inv: InvestorRow): string {
  if (inv.trancheName && inv.trancheName.trim()) {
    return inv.trancheName.trim();
  }
  if (inv.productId) {
    return `Product #${String(inv.productId).slice(0, 8)}`;
  }
  return "Unassigned Tranche";
}

export default function InvestorsTable({
  investors,
  onSelect,
  defaultCurrency = "SAR",
}: InvestorsTableProps) {
  return (
    <div className={styles.tableWrapper}>
      <div className={styles.tableHeaderRow}>
        <h3>Cap Table & Participants</h3>
        <span className={styles.tableCount}>{investors.length} Positions</span>
      </div>
      <div className={styles.tableScroll}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Investor</th>
              <th>Asset & Tranche</th>
              <th>Eligibility / KYC</th>
              <th>Invested Principal</th>
              <th>Ownership</th>
              <th>Status</th>
              <th style={{ textAlign: "right" }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {investors.length > 0 ? (
              investors.map((inv, i) => {
                const statusKey = String(inv.status || "active").toLowerCase();
                const curr = inv.currency || defaultCurrency;
                const trancheLabel = getExactTrancheDisplay(inv);
                return (
                  <tr
                    key={`${inv.id || inv.name}-${inv.productId || i}`}
                    onClick={() => onSelect(inv)}
                    className={styles.row}
                  >
                    <td>
                      <div style={{ fontWeight: 700, color: "#0f172a" }}>
                        {inv.name}
                      </div>
                      {inv.email ? (
                        <div style={{ fontSize: 11, color: "#64748b" }}>
                          {inv.email}
                        </div>
                      ) : null}
                    </td>
                    <td>
                      <div style={{ fontWeight: 600, color: "#0f172a" }}>
                        {inv.asset}
                      </div>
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
                    <td>
                      <span style={{ fontSize: 12, color: "#334155" }}>
                        {formatKycLabel(inv.kycStatus)}
                      </span>
                    </td>
                    <td className={styles.monoText}>
                      {curr} {Number(inv.invested || 0).toLocaleString()}
                    </td>
                    <td className={styles.monoText}>{inv.ownership}</td>
                    <td>
                      <span
                        className={`${styles.status} ${
                          styles[statusKey] || styles.active
                        }`}
                      >
                        {formatStatusLabel(inv.status)}
                      </span>
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <ChevronRight size={15} color="#94a3b8" />
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td
                  colSpan={7}
                  style={{
                    textAlign: "center",
                    padding: "3rem",
                    color: "#64748b",
                  }}
                >
                  No investor participants match the current filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
