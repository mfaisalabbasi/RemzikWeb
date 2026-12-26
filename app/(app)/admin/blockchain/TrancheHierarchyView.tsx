"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Copy, ArrowUpRight, Layers } from "lucide-react";
import type {
  AssetHierarchyNode,
  BlockchainTranchesResponse,
  TrancheNode,
} from "../types/blockchain-intelligence";

function formatUnitsSafe(
  raw: string | null | undefined,
  decimals = 18,
): string {
  if (!raw) return "0";
  try {
    const val = BigInt(raw);
    const divisor = 10n ** BigInt(Math.max(0, decimals));
    const whole = val / divisor;
    const rem = val % divisor;
    if (rem === 0n) return whole.toLocaleString();
    const frac = rem
      .toString()
      .padStart(decimals, "0")
      .slice(0, 4)
      .replace(/0+$/, "");
    return frac ? `${whole.toLocaleString()}.${frac}` : whole.toLocaleString();
  } catch {
    return raw;
  }
}

function shortAddr(addr?: string | null): string {
  if (!addr) return "—";
  if (addr.length <= 14) return addr;
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

function AddressRow({
  role,
  address,
  label,
}: {
  role: string;
  address: string;
  label?: string;
}) {
  const [copied, setCopied] = useState(false);

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      // ignore
    }
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2 text-xs">
      <div className="flex items-center gap-2">
        <span className="rounded bg-emerald-950 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-200">
          {role}
        </span>
        {label ? (
          <span className="font-medium text-slate-700">{label}</span>
        ) : null}
      </div>
      <button
        type="button"
        onClick={onCopy}
        title={address}
        className="inline-flex items-center gap-1.5 font-mono text-[11px] text-slate-800 hover:text-emerald-800"
      >
        <span>{address}</span>
        {copied ? (
          <Check size={12} className="text-emerald-600" />
        ) : (
          <Copy size={12} className="text-slate-400" />
        )}
      </button>
    </div>
  );
}

export function TrancheHierarchyView({
  data,
  onSelectToken,
}: {
  data: BlockchainTranchesResponse | null;
  onSelectToken?: (tokenAddress: string) => void;
}) {
  const [selectedAssetKey, setSelectedAssetKey] = useState<string>("");
  const [selectedTrancheKey, setSelectedTrancheKey] = useState<string>("");

  const assets = useMemo(
    () => (Array.isArray(data?.assets) ? data.assets : []),
    [data],
  );
  const protocolContracts = useMemo(
    () =>
      Array.isArray(data?.protocolContracts) ? data.protocolContracts : [],
    [data],
  );

  const assetEntries = useMemo(
    () =>
      assets.map((asset: AssetHierarchyNode, idx: number) => ({
        key: asset.assetId || `unassigned-${idx}`,
        asset,
      })),
    [assets],
  );

  useEffect(() => {
    if (assetEntries.length === 0) return;
    if (!assetEntries.some((e) => e.key === selectedAssetKey)) {
      setSelectedAssetKey(assetEntries[0].key);
    }
  }, [assetEntries, selectedAssetKey]);

  const currentAsset =
    assetEntries.find((e) => e.key === selectedAssetKey)?.asset ??
    assetEntries[0]?.asset ??
    null;

  const currentTranches = Array.isArray(currentAsset?.tranches)
    ? currentAsset.tranches
    : [];

  const trancheEntries = useMemo(
    () =>
      currentTranches.map((tr: TrancheNode, idx: number) => ({
        key: tr.productId || tr.token?.address || `tranche-${idx}`,
        tranche: tr,
      })),
    [currentTranches],
  );

  useEffect(() => {
    if (trancheEntries.length === 0) {
      setSelectedTrancheKey("");
      return;
    }
    if (!trancheEntries.some((e) => e.key === selectedTrancheKey)) {
      setSelectedTrancheKey(trancheEntries[0].key);
    }
  }, [trancheEntries, selectedTrancheKey]);

  if (!data) {
    return (
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-sm text-slate-600">
        No tranche hierarchy data loaded yet.
      </div>
    );
  }

  const activeTranche =
    trancheEntries.find((e) => e.key === selectedTrancheKey)?.tranche ??
    trancheEntries[0]?.tranche ??
    null;
  const tok = activeTranche?.token ?? null;

  const assetCount = data.assetCount ?? assets.length;
  const trancheCount =
    data.trancheCount ??
    assets.reduce(
      (sum, a) => sum + (Array.isArray(a.tranches) ? a.tranches.length : 0),
      0,
    );

  const vaults = Array.isArray(activeTranche?.vaults)
    ? activeTranche.vaults
    : [];
  const governance = Array.isArray(activeTranche?.governance)
    ? activeTranche.governance
    : [];
  const otherContracts = Array.isArray(activeTranche?.otherContracts)
    ? activeTranche.otherContracts
    : [];

  return (
    <div className="space-y-6">
      {/* Summary Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-4">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Assets
          </div>
          <div className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
            {assetCount}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-4">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Tranches / Products
          </div>
          <div className="mt-1 text-2xl font-bold text-emerald-800 tabular-nums">
            {trancheCount}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-4">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Protocol Contracts
          </div>
          <div className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
            {protocolContracts.length}
          </div>
        </div>
      </div>

      {/* Asset Selector */}
      <div className="space-y-2">
        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
          1. Select Asset
        </div>
        <div className="flex flex-wrap gap-2">
          {assetEntries.map(({ key, asset }) => {
            const active = currentAsset && asset === currentAsset;
            const count =
              asset.trancheCount ??
              (Array.isArray(asset.tranches) ? asset.tranches.length : 0);
            return (
              <button
                key={key}
                type="button"
                onClick={() => setSelectedAssetKey(key)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all ${
                  active
                    ? "border-emerald-900 bg-emerald-950 text-white shadow-sm"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                <Layers size={13} />
                <span>{asset.assetTitle}</span>
                <span className="rounded-full bg-black/15 px-2 py-0.5 text-[10px]">
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tranche Selector + Inspector */}
      {currentAsset && (
        <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5">
          <div className="space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              2. Select Tranche under {currentAsset.assetTitle}
            </div>
            <div className="flex flex-wrap gap-2">
              {trancheEntries.map(({ key, tranche }, idx) => {
                const isSelected = activeTranche === tranche;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSelectedTrancheKey(key)}
                    className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all ${
                      isSelected
                        ? "border-emerald-600 bg-emerald-50 text-emerald-950 ring-1 ring-emerald-500/40"
                        : "border-slate-200 bg-slate-50/60 text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {tranche.productName || `Tranche ${idx + 1}`}
                    {tranche.token?.symbol ? ` (${tranche.token.symbol})` : ""}
                  </button>
                );
              })}
            </div>
          </div>

          {activeTranche && (
            <div className="space-y-4 border-t border-slate-100 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {activeTranche.productName}
                  </h3>
                  <p className="font-mono text-[11px] text-slate-500">
                    {activeTranche.productId
                      ? `Product ID: ${activeTranche.productId}`
                      : "Unlinked legacy pod (no InvestmentProduct ID yet)"}
                  </p>
                </div>
                {tok && onSelectToken && (
                  <button
                    type="button"
                    onClick={() => onSelectToken(tok.address)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-950 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-900"
                  >
                    <span>
                      Inspect Flows ({tok.symbol || shortAddr(tok.address)})
                    </span>
                    <ArrowUpRight size={13} />
                  </button>
                )}
              </div>

              {tok ? (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3">
                    <div className="text-[10px] font-semibold uppercase text-slate-500">
                      Total Supply
                    </div>
                    <div className="mt-1 font-mono text-sm font-bold text-slate-900 tabular-nums">
                      {formatUnitsSafe(tok.totalSupplyRaw, tok.decimals)}
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3">
                    <div className="text-[10px] font-semibold uppercase text-slate-500">
                      Vault Custody
                    </div>
                    <div className="mt-1 font-mono text-sm font-bold text-slate-900 tabular-nums">
                      {formatUnitsSafe(tok.vaultCustodyRaw, tok.decimals)}
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3">
                    <div className="text-[10px] font-semibold uppercase text-slate-500">
                      Marketplace
                    </div>
                    <div className="mt-1 font-mono text-sm font-bold text-slate-900 tabular-nums">
                      {formatUnitsSafe(tok.marketplaceCustodyRaw, tok.decimals)}
                    </div>
                  </div>
                  <div className="rounded-xl border border-emerald-200/70 bg-emerald-50/50 p-3">
                    <div className="text-[10px] font-semibold uppercase text-emerald-700">
                      Free Float
                    </div>
                    <div className="mt-1 font-mono text-sm font-bold text-emerald-900 tabular-nums">
                      {formatUnitsSafe(tok.estimatedFreeFloatRaw, tok.decimals)}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3 text-xs text-amber-900">
                  No ERC-20 `AssetToken` is attached to this tranche entry yet.
                </div>
              )}

              <div className="space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Tranche Contract Addresses
                </div>
                {tok && (
                  <AddressRow
                    role="Token"
                    address={tok.address}
                    label={
                      tok.symbol ? `${tok.name} (${tok.symbol})` : tok.name
                    }
                  />
                )}
                {vaults.map((v) => (
                  <AddressRow
                    key={v.address}
                    role="Vault"
                    address={v.address}
                    label={v.label}
                  />
                ))}
                {governance.map((g) => (
                  <AddressRow
                    key={g.address}
                    role="Governance"
                    address={g.address}
                    label={g.label}
                  />
                ))}
                {otherContracts.map((o) => (
                  <AddressRow
                    key={o.address}
                    role={o.contractType || "Contract"}
                    address={o.address}
                    label={o.label}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Global Protocol Contracts */}
      <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white">
        <div className="border-b border-slate-200/80 bg-slate-50/70 px-5 py-3 text-sm font-semibold text-slate-800">
          Protocol Contracts (Shared)
        </div>
        <div className="divide-y divide-slate-100">
          {protocolContracts.map((pc) => (
            <div
              key={`${pc.contractType}-${pc.address}`}
              className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-xs"
            >
              <div>
                <span className="font-semibold text-slate-900">{pc.label}</span>
                <span className="ml-2 rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-600">
                  {pc.contractType}
                </span>
              </div>
              <span className="font-mono text-slate-700">{pc.address}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
