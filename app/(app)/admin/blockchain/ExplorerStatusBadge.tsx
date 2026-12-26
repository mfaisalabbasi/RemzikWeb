"use client";

import React from "react";
import type { ExplorerTxStatus } from "../types/blockchain-intelligence";

const STATUS_MAP: Record<ExplorerTxStatus, string> = {
  CONFIRMED: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
  PENDING: "bg-amber-50 text-amber-800 border-amber-200/80",
  FAILED: "bg-rose-50 text-rose-700 border-rose-200/80",
  REPLACED: "bg-purple-50 text-purple-700 border-purple-200/80",
  DROPPED: "bg-slate-100 text-slate-700 border-slate-200/80",
  UNKNOWN: "bg-slate-50 text-slate-600 border-slate-200/80",
};

function normalizeStatus(status?: string | null): ExplorerTxStatus {
  const upper = String(status || "UNKNOWN").toUpperCase();
  if (
    upper === "CONFIRMED" ||
    upper === "PENDING" ||
    upper === "FAILED" ||
    upper === "REPLACED" ||
    upper === "DROPPED"
  ) {
    return upper;
  }
  return "UNKNOWN";
}

export function ExplorerStatusBadge({
  status,
}: {
  status?: ExplorerTxStatus | string | null;
}) {
  const safeStatus = normalizeStatus(status);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${STATUS_MAP[safeStatus]}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          safeStatus === "CONFIRMED"
            ? "bg-emerald-500"
            : safeStatus === "PENDING"
              ? "bg-amber-500"
              : safeStatus === "FAILED"
                ? "bg-rose-500"
                : safeStatus === "REPLACED"
                  ? "bg-purple-500"
                  : "bg-slate-400"
        }`}
      />
      {safeStatus}
    </span>
  );
}
