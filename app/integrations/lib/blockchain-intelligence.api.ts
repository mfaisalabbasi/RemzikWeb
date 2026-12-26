import type {
  BlockchainOverviewResponse,
  BlockchainTranchesResponse,
  IndexerHealthResponse,
  MarketplaceListingItem,
  ReconciliationFindingItem,
  TokenAnalyticsItem,
  TokenFlowAnalyticsItem,
  TrackedContractItem,
  UnifiedExplorerRow,
} from "../../(app)/admin/types/blockchain-intelligence";

async function requestJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(url, {
    method: "GET",
    credentials: "include",
    signal,
    headers: {
      Accept: "application/json",
    },
  });

  if (!response.ok) {
    const bodyText = await response.text().catch(() => "");
    throw new Error(
      bodyText || `Request failed (${response.status}) for ${url}`,
    );
  }

  return (await response.json()) as T;
}

export const blockchainIntelligenceApi = {
  getOverview(signal?: AbortSignal) {
    return requestJson<BlockchainOverviewResponse>(
      "/api/admin/blockchain/overview",
      signal,
    );
  },
  getTokens(signal?: AbortSignal) {
    return requestJson<{ items: TokenAnalyticsItem[] }>(
      "/api/admin/blockchain/tokens",
      signal,
    );
  },
  getTokenFlows(tokenAddress?: string, signal?: AbortSignal) {
    const sp = new URLSearchParams();
    if (tokenAddress?.trim()) {
      sp.set("tokenAddress", tokenAddress.trim());
    }
    const qs = sp.toString();
    return requestJson<{ items: TokenFlowAnalyticsItem[] }>(
      `/api/admin/blockchain/tokens/flows${qs ? `?${qs}` : ""}`,
      signal,
    );
  },
  getTranches(signal?: AbortSignal) {
    return requestJson<BlockchainTranchesResponse>(
      "/api/admin/blockchain/tranches",
      signal,
    );
  },
  getContracts(signal?: AbortSignal) {
    return requestJson<{ items: TrackedContractItem[] }>(
      "/api/admin/blockchain/contracts",
      signal,
    );
  },
  getWallet(address: string, signal?: AbortSignal) {
    return requestJson<Record<string, unknown>>(
      `/api/admin/blockchain/wallets/${encodeURIComponent(address)}`,
      signal,
    );
  },
  getListings(signal?: AbortSignal) {
    return requestJson<{ items: MarketplaceListingItem[] }>(
      "/api/admin/blockchain/marketplace/listings",
      signal,
    );
  },
  getHealth(signal?: AbortSignal) {
    return requestJson<IndexerHealthResponse>(
      "/api/admin/blockchain/health",
      signal,
    );
  },
  getReconciliation(signal?: AbortSignal) {
    return requestJson<{ items: ReconciliationFindingItem[] }>(
      "/api/admin/blockchain/reconciliation",
      signal,
    );
  },
  getExplorerUnified(params: {
    query?: string;
    page?: number;
    signal?: AbortSignal;
  }) {
    const sp = new URLSearchParams();
    if (params.query?.trim()) sp.set("query", params.query.trim());
    sp.set("page", String(params.page ?? 1));
    return requestJson<UnifiedExplorerRow[] | { items: UnifiedExplorerRow[] }>(
      `/api/admin/explorer/unified?${sp.toString()}`,
      params.signal,
    );
  },
  getTransactionForensic(txHash: string, signal?: AbortSignal) {
    return requestJson<Record<string, unknown>>(
      `/api/admin/explorer/transaction/${encodeURIComponent(txHash)}`,
      signal,
    );
  },
};
