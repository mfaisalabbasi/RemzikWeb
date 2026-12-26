"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { Search, Loader2, ShieldCheck, ArrowUpRight } from "lucide-react";
import { resolveRuntimeConfig } from "../../../integrations/lib/runtime-config";
import { BlockchainIntelligenceWorkspace } from "./BlockchainIntelligenceWorkspace";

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

type TxStatus =
  | "CONFIRMED"
  | "PENDING"
  | "FAILED"
  | "REPLACED"
  | "DROPPED"
  | "UNKNOWN";

interface ExplorerRow {
  id: string;
  txHash?: string | null;
  targetId?: string | null;
  eventName?: string | null;
  action?: string | null;
  status?: TxStatus | string | null;
  createdAt?: string | null;
}

const STATUS_BADGE_CLASS: Record<TxStatus, string> = {
  CONFIRMED: "bg-emerald-100 text-emerald-700",
  PENDING: "bg-amber-100 text-amber-800",
  FAILED: "bg-rose-100 text-rose-700",
  REPLACED: "bg-purple-100 text-purple-700",
  DROPPED: "bg-slate-200 text-slate-700",
  UNKNOWN: "bg-slate-100 text-slate-600",
};

function normalizeStatus(raw?: string | null): TxStatus {
  const upper = String(raw || "UNKNOWN").toUpperCase();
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

export default function BlockchainExplorer() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<string>("explorer");
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [data, setData] = useState<ExplorerRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const fetchExplorerData = useCallback(async (q: string) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);

    try {
      const apiUrl = await getApiUrl();
      const url = `${apiUrl}/admin/explorer/unified?query=${encodeURIComponent(q)}`;
      const response = await fetch(url, {
        credentials: "include",
        signal: controller.signal,
      });
      if (!response.ok) {
        throw new Error(`Explorer request failed (${response.status})`);
      }
      const json = await response.json();
      const rows = Array.isArray(json)
        ? json
        : Array.isArray(json?.items)
          ? json.items
          : [];
      setData(rows);
    } catch (err: unknown) {
      if (controller.signal.aborted) return;
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void fetchExplorerData(debouncedQuery);
    return () => abortRef.current?.abort();
  }, [debouncedQuery, fetchExplorerData]);

  return (
    <div className="p-4 md:p-8 bg-slate-50 text-slate-800 min-h-screen">
      <div className="max-w-7xl mx-auto space-y-6">
        <header className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2 text-slate-900">
              <ShieldCheck className="text-emerald-600" /> Blockchain
              Intelligence
            </h1>
            <p className="text-slate-500 mt-1">
              Independent on-chain telemetry, explorer feed, and forensic
              verification.
            </p>
          </div>
        </header>

        {/* Main-panel workspace switcher (no right sidebar) */}
        <BlockchainIntelligenceWorkspace
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          getApiUrl={getApiUrl}
        />

        {activeTab === "explorer" && (
          <>
            <div className="relative">
              <Search
                className="absolute left-3 top-3 text-slate-400"
                size={20}
              />
              <input
                value={query}
                className="w-full pl-10 p-3 bg-white shadow-sm rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                placeholder="Search hash, event, or target ID..."
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {error}
              </div>
            )}

            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
              <table className="w-full text-left">
                <thead className="bg-slate-50 border-b border-slate-100">
                  <tr>
                    <th className="p-4 text-xs font-bold uppercase text-slate-500">
                      Status
                    </th>
                    <th className="p-4 text-xs font-bold uppercase text-slate-500">
                      Method
                    </th>
                    <th className="p-4 text-xs font-bold uppercase text-slate-500 hidden md:table-cell">
                      ID / Target
                    </th>
                    <th className="p-4 text-xs font-bold uppercase text-slate-500 hidden sm:table-cell">
                      Date
                    </th>
                    <th className="p-4"></th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="p-10 text-center">
                        <Loader2 className="animate-spin mx-auto text-emerald-600" />
                      </td>
                    </tr>
                  ) : data.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="p-10 text-center text-sm text-slate-500"
                      >
                        No blockchain or audit records found.
                      </td>
                    </tr>
                  ) : (
                    data.map((item) => {
                      const status = normalizeStatus(item.status);
                      const target = item.txHash || item.targetId;
                      const formattedDate = item.createdAt
                        ? new Date(item.createdAt).toLocaleDateString()
                        : "—";

                      return (
                        <tr
                          key={item.id}
                          onClick={() => {
                            if (target) {
                              router.push(
                                `/admin/blockchain/${encodeURIComponent(target)}`,
                              );
                            }
                          }}
                          className="border-b border-slate-50 hover:bg-slate-50 cursor-pointer"
                        >
                          <td className="p-4">
                            <span
                              className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase ${STATUS_BADGE_CLASS[status]}`}
                            >
                              {status}
                            </span>
                          </td>
                          <td className="p-4 font-semibold text-slate-700">
                            {item.eventName || item.action || "Event"}
                          </td>
                          <td className="p-4 font-mono text-xs text-slate-500 hidden md:table-cell">
                            {item.txHash
                              ? `${item.txHash.slice(0, 10)}...${item.txHash.slice(-6)}`
                              : item.targetId || "—"}
                          </td>
                          <td className="p-4 text-sm text-slate-400 hidden sm:table-cell">
                            {formattedDate}
                          </td>
                          <td className="p-4 text-right">
                            <ArrowUpRight
                              size={18}
                              className="text-slate-300 inline"
                            />
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
