"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  Scale,
  CheckCircle2,
  XCircle,
  Clock,
  ArrowRight,
  User,
  AlertCircle,
} from "lucide-react";
import { useAlert } from "@/app/integrations/Alert/AlertContext";
import styles from "./Dashbaord.module.css";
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

enum DisputeStatus {
  OPEN = "OPEN",
  UNDER_REVIEW = "UNDER_REVIEW",
  RESOLVED_FAVOR_BUYER = "RESOLVED_FAVOR_BUYER",
  RESOLVED_FAVOR_SELLER = "RESOLVED_FAVOR_SELLER",
}

export function DisputeMonitor() {
  const [disputes, setDisputes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const { showAlert } = useAlert();

  const fetchDisputes = useCallback(async () => {
    try {
      const apiUrl = await getApiUrl();
      const res = await fetch(`${apiUrl}/disputes/admin/all`, {
        credentials: "include",
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData?.message || "Ledger sync failed");
      }
      const data = await res.json();

      const active = Array.isArray(data)
        ? data.filter((d: any) =>
            [DisputeStatus.OPEN, DisputeStatus.UNDER_REVIEW].includes(d.status),
          )
        : [];
      setDisputes(active);
    } catch (error: any) {
      showAlert("error", error?.message || "Ledger sync failed");
    } finally {
      setLoading(false);
    }
  }, [showAlert]);

  useEffect(() => {
    fetchDisputes();
  }, [fetchDisputes]);
  const handleResolve = async (id: string, status: DisputeStatus) => {
    const isRefundBuyer = status === DisputeStatus.RESOLVED_FAVOR_BUYER;
    const verdict = isRefundBuyer ? "REFUND BUYER" : "RELEASE TO SELLER";
    const action: "APPROVE" | "REJECT" = isRefundBuyer ? "APPROVE" : "REJECT";

    const adminNote = window.prompt(`Official verdict for ${verdict}:`);
    if (!adminNote || !adminNote.trim()) return;

    try {
      setResolvingId(id);
      const apiUrl = await getApiUrl();
      const res = await fetch(`${apiUrl}/disputes/${id}/resolve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          disputeId: id,
          action,
          status,
          adminNote: adminNote.trim(),
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData?.message || "Settlement failed on ledger");
      }
      showAlert("success", `Institutional Resolution: ${verdict} Completed`);
      fetchDisputes();
    } catch (err: any) {
      showAlert("error", err?.message || "Settlement failed on ledger");
    } finally {
      setResolvingId(null);
    }
  };

  return (
    <div className={styles.sectionContainer}>
      <div className="flex items-center justify-between mb-8 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-4">
          <div className={styles.iconBox}>
            <Scale size={20} />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-slate-800 tracking-tight">
              Remzik Arbitration
            </h3>
            <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">
              Global Escrow Settlement
            </p>
          </div>
        </div>
        <div className={styles.statusPill}>
          {disputes.length} PENDING REVIEW
        </div>
      </div>

      <div className="flex flex-col">
        {loading ? (
          <div className="py-12 text-center text-[10px] font-bold text-slate-300 animate-pulse uppercase">
            Syncing...
          </div>
        ) : disputes.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400 font-medium italic">
            No system friction detected.
          </div>
        ) : (
          disputes.map((dispute: any) => {
            const isBusy = resolvingId === dispute.id;

            return (
              <div key={dispute.id} className={styles.disputeCard}>
                <div className={styles.cardHeader}>
                  <div className="flex items-center gap-3">
                    <span className={styles.reference}>
                      #{dispute.referenceId?.slice(-8).toUpperCase()}
                    </span>
                    <span className="text-[9px] bg-amber-50 text-amber-600 px-2 py-0.5 rounded font-black italic uppercase">
                      {dispute.type.replace("_", " ")}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-bold uppercase">
                    <Clock size={12} />{" "}
                    {new Date(dispute.createdAt).toLocaleDateString()}
                  </div>
                </div>

                <div className={styles.cardBody}>
                  <div>
                    <p className={styles.label}>Dispute Reason</p>
                    <p className={styles.reasonText}>
                      {dispute.reason || "No detail provided"}
                    </p>
                  </div>
                  <div>
                    <p className={styles.label}>Case Identity</p>
                    <div className={styles.identityBox}>
                      <User size={14} className="text-slate-400" />
                      <span className="text-[11px] font-mono font-bold text-slate-600">
                        ID: {dispute.userId?.slice(0, 14)}...
                      </span>
                    </div>
                  </div>
                </div>

                <div className={styles.footer}>
                  <div className="flex items-center gap-2 text-[10px] text-slate-400 italic">
                    <AlertCircle size={12} /> Pending Final Settlement
                  </div>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        handleResolve(
                          dispute.id,
                          DisputeStatus.RESOLVED_FAVOR_BUYER,
                        )
                      }
                      className={`${styles.actionButton} ${styles.refundBtn} group`}
                    >
                      <XCircle size={14} /> REFUND BUYER
                      <ArrowRight
                        size={12}
                        className="opacity-0 group-hover:opacity-100 transition-all"
                      />
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        handleResolve(
                          dispute.id,
                          DisputeStatus.RESOLVED_FAVOR_SELLER,
                        )
                      }
                      className={`${styles.actionButton} ${styles.releaseBtn} group`}
                    >
                      <CheckCircle2 size={14} />{" "}
                      {isBusy ? "SETTLING..." : "RELEASE TO SELLER"}
                      <ArrowRight
                        size={12}
                        className="opacity-0 group-hover:opacity-100 transition-all"
                      />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
