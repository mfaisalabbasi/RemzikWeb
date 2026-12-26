"use client";

import React from "react";
import type { ProvenanceMeta } from "../types/blockchain-intelligence";

const BADGE_STYLES: Record<ProvenanceMeta["freshness"], string> = {
  live: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
  cached: "bg-sky-50 text-sky-700 border-sky-200/80",
  stale: "bg-amber-50 text-amber-800 border-amber-200/80",
  error: "bg-rose-50 text-rose-700 border-rose-200/80",
};

export function ProvenanceBanner({
  provenance,
}: {
  provenance: ProvenanceMeta | null | undefined;
}) {
  if (!provenance) return null;

  const freshness = BADGE_STYLES[provenance.freshness]
    ? provenance.freshness
    : "stale";
  const syncedLabel = provenance.syncedAt
    ? new Date(provenance.syncedAt).toLocaleTimeString()
    : "—";

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/80 px-3.5 py-2 text-xs text-slate-600">
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${BADGE_STYLES[freshness]}`}
        >
          {freshness}
        </span>
        <span>
          Source:{" "}
          <strong className="font-semibold text-slate-900">
            {provenance.source}
          </strong>
        </span>
        <span className="text-slate-300">•</span>
        <span className="tabular-nums">Chain ID: {provenance.chainId}</span>
        <span className="text-slate-300">•</span>
        <span className="tabular-nums">
          Block:{" "}
          <strong className="font-mono text-slate-900">
            {provenance.blockNumber !== null &&
            provenance.blockNumber !== undefined
              ? String(provenance.blockNumber)
              : "—"}
          </strong>
        </span>
        {provenance.contractAddress ? (
          <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] text-slate-600 border border-slate-200/70">
            {provenance.contractAddress}
          </span>
        ) : null}
      </div>
      <div className="text-[11px] text-slate-500 tabular-nums">
        Synced: {syncedLabel}
        {provenance.errorMessage ? (
          <span className="ml-2 font-medium text-rose-600">
            ({provenance.errorMessage})
          </span>
        ) : null}
      </div>
    </div>
  );
}
