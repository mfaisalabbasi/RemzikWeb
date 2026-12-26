"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { blockchainIntelligenceApi } from "../../../integrations/lib/blockchain-intelligence.api";
import type { UnifiedExplorerRow } from "../types/blockchain-intelligence";
import { ExplorerStatusBadge } from "./ExplorerStatusBadge";

export function UnifiedExplorerClient({
  initialQuery = "",
}: {
  initialQuery?: string;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [debouncedQuery, setDebouncedQuery] = useState(initialQuery);
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<UnifiedExplorerRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
      setDebouncedQuery(query);
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    blockchainIntelligenceApi
      .getExplorerUnified({
        query: debouncedQuery,
        page,
        signal: controller.signal,
      })
      .then((data) => {
        const list = Array.isArray(data) ? data : (data.items ?? []);
        setRows(list);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : String(err));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [debouncedQuery, page]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by txHash, eventName, or targetId..."
          className="w-full max-w-md rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 shadow-sm outline-none transition-all focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
        />
        <div className="flex items-center gap-2 text-xs font-medium text-slate-600 tabular-nums">
          <button
            type="button"
            disabled={page <= 1 || loading}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 transition-colors hover:bg-slate-50 disabled:opacity-40"
          >
            Prev
          </button>
          <span className="px-1">Page {page}</span>
          <button
            type="button"
            disabled={loading || rows.length < 20}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 transition-colors hover:bg-slate-50 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          Failed to load explorer data: {error}
        </div>
      ) : null}

      <div className="overflow-x-auto rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <table className="min-w-full divide-y divide-slate-100 text-left text-sm">
          <thead className="bg-slate-50/80 text-[10px] font-bold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Event / Action</th>
              <th className="px-4 py-3">Tx Hash / Target</th>
              <th className="px-4 py-3 text-right">Block</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading && rows.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-8 text-center text-slate-500"
                >
                  Loading chain & audit records...
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-8 text-center text-slate-500"
                >
                  No matching records found.
                </td>
              </tr>
            ) : (
              rows.map((row) => {
                const target = row.txHash || row.targetId;
                const href = target
                  ? `/admin/blockchain/${encodeURIComponent(target)}`
                  : null;
                return (
                  <tr
                    key={row.id}
                    className="transition-colors hover:bg-slate-50/80"
                  >
                    <td className="px-4 py-3 text-xs font-semibold text-slate-500">
                      {row.kind}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      {href ? (
                        <Link
                          href={href}
                          className="text-emerald-900 underline decoration-emerald-300 underline-offset-2 hover:text-emerald-700"
                        >
                          {row.title}
                        </Link>
                      ) : (
                        row.title
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">
                      {target || "—"}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-slate-700 tabular-nums">
                      {row.blockNumber ?? "—"}
                    </td>
                    <td className="px-4 py-3">
                      <ExplorerStatusBadge status={row.status} />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
