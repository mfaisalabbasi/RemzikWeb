"use client";

import { useEffect, useState } from "react";
import {
  Loader2,
  AlertTriangle,
  Code2,
  Copy,
  Check,
  Activity,
  Blocks,
  Layers,
  Coins,
  FileCode2,
  Store,
  Wallet,
  Scale,
  ArrowRight,
  ShieldCheck,
  Radio,
} from "lucide-react";
import { ProvenanceBanner } from "./ProvenanceBanner";
import { TrancheHierarchyView } from "./TrancheHierarchyView";
import type { BlockchainTranchesResponse } from "../types/blockchain-intelligence";

const TABS = [
  { id: "overview", label: "Overview", icon: Blocks },
  { id: "tranches", label: "Tranches", icon: Layers },
  { id: "tokens", label: "Tokens", icon: Coins },
  { id: "wallets", label: "Wallets", icon: Wallet },
  { id: "contracts", label: "Contracts", icon: FileCode2 },
  { id: "marketplace", label: "Marketplace", icon: Store },
  { id: "health", label: "Health", icon: Radio },
  { id: "reconciliation", label: "Reconciliation", icon: Scale },
  { id: "explorer", label: "Explorer Feed", icon: Activity },
] as const;

interface Props {
  activeTab: string;
  onSelectTab: (tab: string) => void;
  getApiUrl: () => Promise<string>;
}

function formatUnitsSafe(
  raw?: string | number | bigint | null,
  decimals = 18,
): string {
  if (raw === null || raw === undefined || raw === "") return "0";
  const str = String(raw).trim();
  try {
    const signed = BigInt(str);
    const negative = signed < 0n;
    const val = negative ? -signed : signed;
    const safeDecimals = Math.max(0, Number(decimals) || 18);
    const divisor = 10n ** BigInt(safeDecimals);
    const whole = val / divisor;
    const rem = val % divisor;
    const prefix = negative ? "-" : "";

    if (rem === 0n) return `${prefix}${whole.toLocaleString()}`;
    const frac = rem
      .toString()
      .padStart(safeDecimals, "0")
      .slice(0, 4)
      .replace(/0+$/, "");
    return frac
      ? `${prefix}${whole.toLocaleString()}.${frac}`
      : `${prefix}${whole.toLocaleString()}`;
  } catch {
    return str;
  }
}

function computeSharePct(
  partRaw?: string | null,
  totalRaw?: string | null,
): number {
  try {
    const part = BigInt(partRaw || "0");
    const total = BigInt(totalRaw || "0");
    if (total <= 0n || part <= 0n) return 0;
    const bps = Number((part * 10000n) / total);
    return Math.min(100, Math.max(0, bps / 100));
  } catch {
    return 0;
  }
}

function shortAddr(addr?: string | null): string {
  if (!addr) return "—";
  if (addr.length <= 14) return addr;
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

function CopyChip({
  value,
  display,
}: {
  value?: string | null;
  display?: string;
}) {
  const [copied, setCopied] = useState(false);
  if (!value) return <span className="text-slate-400">—</span>;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      // ignore clipboard errors in restricted contexts
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={value}
      className="group inline-flex items-center gap-1.5 rounded-md border border-slate-200/80 bg-slate-50 px-2 py-0.5 font-mono text-[11px] text-slate-700 transition-colors hover:border-emerald-300 hover:bg-emerald-50/60 hover:text-emerald-900"
    >
      <span>{display ?? shortAddr(value)}</span>
      {copied ? (
        <Check size={11} className="text-emerald-600" />
      ) : (
        <Copy
          size={11}
          className="text-slate-400 group-hover:text-emerald-700"
        />
      )}
    </button>
  );
}

function KpiCard({
  label,
  value,
  sublabel,
  accent = "default",
  title,
}: {
  label: string;
  value: string | number;
  sublabel?: string;
  accent?: "default" | "emerald" | "amber" | "rose";
  title?: string;
}) {
  const valueTone =
    accent === "emerald"
      ? "text-emerald-800"
      : accent === "amber"
        ? "text-amber-700"
        : accent === "rose"
          ? "text-rose-700"
          : "text-slate-900";

  return (
    <div
      title={title}
      className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 transition-colors hover:bg-white"
    >
      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
        {label}
      </p>
      <p
        className={`mt-1.5 text-xl font-bold tracking-tight tabular-nums ${valueTone}`}
      >
        {value}
      </p>
      {sublabel ? (
        <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
          {sublabel}
        </p>
      ) : null}
    </div>
  );
}

function EmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/40 px-6 py-12 text-center">
      <ShieldCheck size={24} className="mb-2.5 text-slate-300" />
      <p className="text-sm font-semibold text-slate-700">{title}</p>
      <p className="mt-1 max-w-md text-xs text-slate-500">{description}</p>
    </div>
  );
}

export function BlockchainIntelligenceWorkspace({
  activeTab,
  onSelectTab,
  getApiUrl,
}: Props) {
  const [payload, setPayload] = useState<any>(null);
  const [walletAddress, setWalletAddress] = useState("");
  const [selectedTokenAddress, setSelectedTokenAddress] = useState<
    string | null
  >(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showRawJson, setShowRawJson] = useState(false);

  useEffect(() => {
    if (activeTab === "explorer") return;
    if (activeTab === "wallets" && !walletAddress.trim()) {
      setPayload(null);
      setError(null);
      return;
    }

    let active = true;
    setLoading(true);
    setError(null);

    const tokenFlowsPath = selectedTokenAddress
      ? `/admin/blockchain/tokens/flows?tokenAddress=${encodeURIComponent(selectedTokenAddress)}`
      : "/admin/blockchain/tokens/flows";

    const endpointMap: Record<string, string> = {
      overview: "/admin/blockchain/overview",
      tranches: "/admin/blockchain/tranches",
      tokens: tokenFlowsPath,
      wallets: `/admin/blockchain/wallets/${encodeURIComponent(walletAddress.trim())}`,
      contracts: "/admin/blockchain/contracts",
      marketplace: "/admin/blockchain/marketplace/listings",
      health: "/admin/blockchain/health",
      reconciliation: "/admin/blockchain/reconciliation",
    };

    const path = endpointMap[activeTab];
    if (!path) return;

    getApiUrl()
      .then(async (apiUrl) => {
        const res = await fetch(`${apiUrl}${path}`, { credentials: "include" });
        if (activeTab === "tokens" && res.status === 404) {
          return fetch(`${apiUrl}/admin/blockchain/tokens`, {
            credentials: "include",
          });
        }
        return res;
      })
      .then(async (res) => {
        if (!res.ok) {
          const text = await res.text().catch(() => "");
          throw new Error(text || `Endpoint failed (${res.status})`);
        }
        return res.json();
      })
      .then((json) => {
        if (!active) return;
        setPayload(json);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : String(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeTab, walletAddress, selectedTokenAddress, getApiUrl]);

  const items: any[] = Array.isArray(payload?.items) ? payload.items : [];

  return (
    <div className="space-y-4">
      {/* Segmented Navigation Bar */}
      <nav
        aria-label="Blockchain Intelligence sections"
        className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-sm"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                isActive
                  ? "bg-emerald-950 text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
              }`}
            >
              <Icon
                size={13}
                className={isActive ? "text-emerald-300" : "text-slate-400"}
              />
              {tab.label}
            </button>
          );
        })}
      </nav>

      {activeTab !== "explorer" && (
        <div className="space-y-5 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          {/* Top Provenance & Raw JSON Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="min-w-[260px] flex-1">
              <ProvenanceBanner provenance={payload?.provenance} />
            </div>
            {payload && (
              <button
                type="button"
                onClick={() => setShowRawJson((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
              >
                <Code2 size={13} />
                {showRawJson ? "Hide JSON" : "Inspect JSON"}
              </button>
            )}
          </div>

          {/* Wallet Search Input */}
          {activeTab === "wallets" && (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Wallet
                  size={15}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  value={walletAddress}
                  onChange={(e) => setWalletAddress(e.target.value)}
                  placeholder="Enter 0x wallet address to inspect on-chain balances & recovery lineage..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2.5 pl-10 pr-4 font-mono text-xs text-slate-900 outline-none transition-all focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>
            </div>
          )}

          {/* Active Token Flow Filter Pill */}
          {activeTab === "tokens" && selectedTokenAddress && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50/60 px-3.5 py-2 text-xs text-emerald-900">
              <span>
                Filtered to tranche token:{" "}
                <span className="font-mono font-semibold">
                  {selectedTokenAddress}
                </span>
              </span>
              <button
                type="button"
                onClick={() => setSelectedTokenAddress(null)}
                className="font-semibold text-emerald-800 underline hover:text-emerald-950"
              >
                Show all tokens
              </button>
            </div>
          )}

          {/* Main Content Body */}
          {loading ? (
            <div className="flex flex-col items-center justify-center py-14 text-slate-400">
              <Loader2 className="animate-spin text-emerald-700" size={24} />
              <p className="mt-2.5 text-xs font-medium">
                Querying live RPC & indexed ledger...
              </p>
            </div>
          ) : error ? (
            <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50/70 p-4 text-sm text-rose-800">
              <AlertTriangle
                className="mt-0.5 shrink-0 text-rose-600"
                size={16}
              />
              <div>
                <p className="font-semibold">
                  Live Blockchain Read Unavailable
                </p>
                <p className="mt-0.5 font-mono text-xs text-rose-700">
                  {error}
                </p>
              </div>
            </div>
          ) : activeTab === "wallets" && !walletAddress.trim() ? (
            <EmptyState
              title="Wallet Forensic Lookup"
              description="Paste any 0x address above to pull direct RPC native/ERC-20 balances, recovery chain edges, and recent on-chain transfers."
            />
          ) : showRawJson ? (
            <pre className="max-h-[540px] overflow-auto rounded-xl border border-slate-200 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-emerald-100">
              {JSON.stringify(payload, null, 2)}
            </pre>
          ) : activeTab === "overview" ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
                <KpiCard
                  label="Head Block"
                  value={Number(payload?.headBlock ?? 0).toLocaleString()}
                  sublabel={`Chain ID ${payload?.provenance?.chainId ?? "—"}`}
                />
                <KpiCard
                  label="Assets"
                  value={payload?.uniqueAssetsCount ?? 0}
                  sublabel="Grouped RWA properties"
                />
                <KpiCard
                  label="Tranches"
                  value={payload?.uniqueTranchesCount ?? 0}
                  sublabel="Investment products"
                  accent="emerald"
                />
                <KpiCard
                  label="Asset Tokens"
                  value={payload?.activeTokensCount ?? 0}
                  sublabel="Indexed ERC-20 pods"
                  accent="emerald"
                />
                <KpiCard
                  label="Tracked Contracts"
                  value={payload?.trackedContractsCount ?? 0}
                  sublabel="Active on-chain registries"
                />
                <KpiCard
                  label="Indexer Lag"
                  value={`${payload?.checkpoint?.lagBlocks ?? 0} blk`}
                  sublabel={payload?.checkpoint?.status ?? "UNINITIALIZED"}
                  accent={
                    (payload?.checkpoint?.lagBlocks ?? 0) === 0
                      ? "emerald"
                      : "amber"
                  }
                />
              </div>
            </div>
          ) : activeTab === "tranches" ? (
            <TrancheHierarchyView
              data={(payload as BlockchainTranchesResponse) ?? null}
              onSelectToken={(tokenAddr) => {
                setSelectedTokenAddress(tokenAddr);
                onSelectTab("tokens");
              }}
            />
          ) : activeTab === "tokens" ? (
            items.length === 0 ? (
              <EmptyState
                title="No Tracked Asset Tokens"
                description="Once an AssetPodDeployed event is indexed or seeded into chain_tracked_contracts, supply allocation, custody, and transfer routes will appear here."
              />
            ) : (
              <div className="space-y-5">
                {items.map((tok, tokIdx) => {
                  const vaultPct = computeSharePct(
                    tok.vaultCustodyRaw,
                    tok.totalSupplyRaw,
                  );
                  const marketPct = computeSharePct(
                    tok.marketplaceCustodyRaw,
                    tok.totalSupplyRaw,
                  );
                  const floatPct = Math.max(0, 100 - vaultPct - marketPct);

                  return (
                    <div
                      key={`${tok.address ?? "token"}-${tokIdx}`}
                      className="space-y-5 rounded-2xl border border-slate-200/80 bg-white p-5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-base font-bold text-slate-900">
                              {tok.name}
                            </h3>
                            {tok.symbol ? (
                              <span className="rounded-md border border-emerald-200/60 bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                                {tok.symbol}
                              </span>
                            ) : null}
                            {(tok.assetTitle || tok.productName) && (
                              <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                                {[tok.assetTitle, tok.productName]
                                  .filter(Boolean)
                                  .join(" → ")}
                              </span>
                            )}
                          </div>
                          <CopyChip value={tok.address} display={tok.address} />
                        </div>
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700 tabular-nums">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                          {tok.indexedInvestorCount ?? 0} Indexed Investors
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                        <KpiCard
                          label="Total Supply"
                          value={formatUnitsSafe(
                            tok.totalSupplyRaw,
                            tok.decimals,
                          )}
                        />
                        <KpiCard
                          label="Vault Custody"
                          value={formatUnitsSafe(
                            tok.vaultCustodyRaw,
                            tok.decimals,
                          )}
                          sublabel={`${vaultPct.toFixed(1)}% of supply`}
                        />
                        <KpiCard
                          label="Marketplace Escrow"
                          value={formatUnitsSafe(
                            tok.marketplaceCustodyRaw,
                            tok.decimals,
                          )}
                          sublabel={`${marketPct.toFixed(1)}% of supply`}
                        />
                        <KpiCard
                          label="Est. Free Float"
                          value={formatUnitsSafe(
                            tok.estimatedFreeFloatRaw,
                            tok.decimals,
                          )}
                          sublabel={`${floatPct.toFixed(1)}% circulating`}
                          accent="emerald"
                        />
                      </div>

                      {/* Allocation Bar */}
                      <div className="space-y-1.5">
                        <div className="flex h-2 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="bg-slate-700 transition-all"
                            style={{ width: `${vaultPct}%` }}
                            title={`Vault Custody: ${vaultPct.toFixed(1)}%`}
                          />
                          <div
                            className="bg-amber-500 transition-all"
                            style={{ width: `${marketPct}%` }}
                            title={`Marketplace Escrow: ${marketPct.toFixed(1)}%`}
                          />
                          <div
                            className="bg-emerald-500 transition-all"
                            style={{ width: `${floatPct}%` }}
                            title={`Estimated Free Float: ${floatPct.toFixed(1)}%`}
                          />
                        </div>
                        <div className="flex flex-wrap gap-4 text-[11px] text-slate-500">
                          <span className="inline-flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-full bg-slate-700" />{" "}
                            Vault
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-full bg-amber-500" />{" "}
                            Marketplace
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-full bg-emerald-500" />{" "}
                            Free Float
                          </span>
                        </div>
                      </div>

                      {Array.isArray(tok.topRoutes) &&
                        tok.topRoutes.length > 0 && (
                          <div>
                            <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                              Top Transfer Routes
                            </p>
                            <div className="overflow-x-auto rounded-xl border border-slate-200/80">
                              <table className="w-full text-left text-xs">
                                <thead className="border-b border-slate-100 bg-slate-50/80 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                                  <tr>
                                    <th className="px-3.5 py-2.5">Route</th>
                                    <th className="px-3.5 py-2.5 text-right">
                                      Transfers
                                    </th>
                                    <th className="px-3.5 py-2.5 text-right">
                                      Volume
                                    </th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                  {tok.topRoutes
                                    .slice(0, 10)
                                    .map((r: any, idx: number) => (
                                      <tr
                                        key={`${r.from}-${r.to}-${idx}`}
                                        className="transition-colors hover:bg-slate-50/60"
                                      >
                                        <td className="px-3.5 py-2.5">
                                          <div className="flex items-center gap-2">
                                            <CopyChip value={r.from} />
                                            <ArrowRight
                                              size={12}
                                              className="text-slate-300"
                                            />
                                            <CopyChip value={r.to} />
                                          </div>
                                        </td>
                                        <td className="px-3.5 py-2.5 text-right font-medium text-slate-600 tabular-nums">
                                          {r.txCount}
                                        </td>
                                        <td className="px-3.5 py-2.5 text-right font-mono font-semibold text-slate-900 tabular-nums">
                                          {formatUnitsSafe(
                                            r.amountRaw,
                                            tok.decimals,
                                          )}
                                        </td>
                                      </tr>
                                    ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        )}
                    </div>
                  );
                })}
              </div>
            )
          ) : activeTab === "contracts" ? (
            items.length === 0 ? (
              <EmptyState
                title="No Tracked Contracts"
                description="Active protocol contracts discovered by the indexer or environment config will list their native and token custody balances here."
              />
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200/80">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50/80 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Type</th>
                      <th className="px-4 py-3">Label & Hierarchy</th>
                      <th className="px-4 py-3">Address</th>
                      <th className="px-4 py-3 text-right">Native Balance</th>
                      <th className="px-4 py-3">Token Custody</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {items.map((c, idx) => (
                      <tr
                        key={`${c.address ?? "contract"}-${c.contractType ?? ""}-${idx}`}
                        className="transition-colors hover:bg-slate-50/60"
                      >
                        <td className="px-4 py-3">
                          <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-700">
                            {c.contractType}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-slate-800">
                            {c.label}
                          </div>
                          {(c.assetTitle || c.productName) && (
                            <div className="text-[11px] text-slate-500">
                              {[c.assetTitle, c.productName]
                                .filter(Boolean)
                                .join(" → ")}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <CopyChip value={c.address} />
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-slate-900 tabular-nums">
                          {formatUnitsSafe(c.nativeBalanceWei, 18)}
                        </td>
                        <td className="px-4 py-3 font-mono text-[11px] text-slate-600">
                          {Array.isArray(c.tokenBalances) &&
                          c.tokenBalances.length > 0
                            ? c.tokenBalances
                                .map(
                                  (tb: any) =>
                                    `${tb.symbol || "TOK"}: ${formatUnitsSafe(tb.balanceRaw, tb.decimals)}`,
                                )
                                .join(" · ")
                            : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          ) : activeTab === "marketplace" ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <KpiCard
                  label="Active Listings"
                  value={payload?.activeListingsCount ?? 0}
                  accent="emerald"
                />
                <KpiCard
                  label="Listed Units Sum"
                  value={formatUnitsSafe(
                    payload?.sumActiveListingAmountRaw,
                    payload?.decimals ?? 18,
                  )}
                  sublabel="Token units"
                  title={`Raw wei: ${payload?.sumActiveListingAmountRaw ?? "0"}`}
                />
              </div>
              {items.length === 0 ? (
                <EmptyState
                  title="No Marketplace Listings Indexed"
                  description="Secondary-market listings emitted by the Marketplace contract will appear here with live on-chain active status."
                />
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200/80">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50/80 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Listing ID</th>
                        <th className="px-4 py-3">Seller</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Amount</th>
                        <th className="px-4 py-3">Last Event</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {items.map((l, idx) => (
                        <tr
                          key={`${l.listingId ?? "listing"}-${l.lastTxHash ?? "tx"}-${idx}`}
                          className="transition-colors hover:bg-slate-50/60"
                        >
                          <td className="px-4 py-3 font-mono font-semibold text-slate-800">
                            {l.listingId || "—"}
                          </td>
                          <td className="px-4 py-3">
                            <CopyChip value={l.seller} />
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                l.active
                                  ? "border border-emerald-200/60 bg-emerald-50 text-emerald-700"
                                  : "border border-slate-200/60 bg-slate-100 text-slate-600"
                              }`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                  l.active ? "bg-emerald-500" : "bg-slate-400"
                                }`}
                              />
                              {l.active ? "Active" : "Inactive"}
                            </span>
                          </td>
                          <td
                            title={
                              l.onChainAmountRaw != null
                                ? `Raw wei: ${l.onChainAmountRaw}`
                                : undefined
                            }
                            className="px-4 py-3 text-right font-mono font-semibold text-slate-900 tabular-nums"
                          >
                            {l.onChainAmountRaw != null
                              ? formatUnitsSafe(
                                  l.onChainAmountRaw,
                                  l.decimals ?? 18,
                                )
                              : "—"}
                          </td>
                          <td className="px-4 py-3 text-slate-500">
                            {l.lastEventType || "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : activeTab === "wallets" ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/60 p-4">
                <CopyChip value={payload?.address} display={payload?.address} />
                <div className="text-right">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    Native Balance
                  </p>
                  <p className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                    {formatUnitsSafe(payload?.nativeBalanceWei, 18)}
                  </p>
                </div>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-slate-200/80 p-4">
                  <p className="mb-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Token Balances
                  </p>
                  {(payload?.tokenBalances ?? []).length === 0 ? (
                    <p className="text-xs text-slate-400">
                      No tracked token balances.
                    </p>
                  ) : (
                    <ul className="divide-y divide-slate-100 text-xs">
                      {payload.tokenBalances.map((tb: any, idx: number) => (
                        <li
                          key={`${tb.tokenAddress ?? "tok"}-${tb.symbol ?? ""}-${idx}`}
                          className="flex items-center justify-between py-2"
                        >
                          <span className="font-semibold text-slate-700">
                            {tb.symbol || shortAddr(tb.tokenAddress)}
                          </span>
                          <span className="font-mono font-bold text-slate-900 tabular-nums">
                            {formatUnitsSafe(tb.balanceRaw, tb.decimals)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <div className="rounded-xl border border-slate-200/80 p-4">
                  <p className="mb-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Recovery Lineage
                  </p>
                  {(payload?.recoveries ?? []).length === 0 ? (
                    <p className="text-xs text-slate-400">
                      No recovery events recorded.
                    </p>
                  ) : (
                    <ul className="space-y-2 text-xs">
                      {payload.recoveries.map((r: any, idx: number) => (
                        <li
                          key={`${r.id ?? "rec"}-${r.oldWallet ?? ""}-${r.newWallet ?? ""}-${idx}`}
                          className="flex items-center gap-2"
                        >
                          <CopyChip value={r.oldWallet} />
                          <ArrowRight size={12} className="text-slate-300" />
                          <CopyChip value={r.newWallet} />
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          ) : activeTab === "health" ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <KpiCard
                  label="RPC Reachable"
                  value={payload?.rpcReachable ? "ONLINE" : "OFFLINE"}
                  accent={payload?.rpcReachable ? "emerald" : "rose"}
                />
                <KpiCard
                  label="RPC Latency"
                  value={
                    payload?.rpcLatencyMs != null
                      ? `${payload.rpcLatencyMs} ms`
                      : "—"
                  }
                  accent={
                    payload?.rpcLatencyMs != null && payload.rpcLatencyMs < 250
                      ? "emerald"
                      : "amber"
                  }
                />
              </div>
              <div className="overflow-x-auto rounded-xl border border-slate-200/80">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50/80 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Scope</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Indexed Block</th>
                      <th className="px-4 py-3 text-right">Lag</th>
                      <th className="px-4 py-3">Last Run</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(payload?.checkpoints ?? []).map(
                      (cp: any, idx: number) => (
                        <tr
                          key={`${cp.scopeKey ?? "scope"}-${cp.lastRunAt ?? ""}-${idx}`}
                          className="hover:bg-slate-50/60"
                        >
                          <td className="px-4 py-3 font-mono font-semibold text-slate-800">
                            {cp.scopeKey}
                          </td>
                          <td className="px-4 py-3">
                            <span className="rounded-full border border-emerald-200/60 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-700">
                              {cp.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums">
                            {cp.lastIndexedBlock}
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums">
                            {cp.lagBlocks}
                          </td>
                          <td className="px-4 py-3 text-slate-500">
                            {cp.lastRunAt
                              ? new Date(cp.lastRunAt).toLocaleString()
                              : "—"}
                          </td>
                        </tr>
                      ),
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : items.length === 0 ? (
            <EmptyState
              title="No Reconciliation Findings"
              description="Web2-vs-Web3 parity mismatches detected by scheduled or manual reconciliation runs will be logged here."
            />
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200/80">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50/80 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Subject</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Delta</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((f, idx) => (
                    <tr
                      key={`${f.id ?? "finding"}-${f.category ?? ""}-${f.subjectKey ?? ""}-${f.status ?? ""}-${f.deltaRaw ?? ""}-${idx}`}
                      className="hover:bg-slate-50/60"
                    >
                      <td className="px-4 py-3 font-medium text-slate-700">
                        {f.category}
                      </td>
                      <td className="px-4 py-3 font-mono">{f.subjectKey}</td>
                      <td className="px-4 py-3 font-bold uppercase text-slate-800">
                        {f.status}
                      </td>
                      <td
                        title={
                          f.deltaRaw != null
                            ? `Raw wei: ${f.deltaRaw}`
                            : undefined
                        }
                        className="px-4 py-3 text-right font-mono tabular-nums"
                      >
                        {formatUnitsSafe(f.deltaRaw, f.decimals ?? 18)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
