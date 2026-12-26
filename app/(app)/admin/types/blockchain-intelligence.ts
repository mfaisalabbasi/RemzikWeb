export type FreshnessState = "live" | "cached" | "stale" | "error";
export type DataSourceType = "rpc_direct" | "indexed_event" | "hybrid";

export type ExplorerTxStatus =
  | "PENDING"
  | "CONFIRMED"
  | "FAILED"
  | "REPLACED"
  | "DROPPED"
  | "UNKNOWN";

export interface ProvenanceMeta {
  chainId: number;
  networkName?: string;
  contractAddress?: string | null;
  blockNumber: number | string | null;
  syncedAt: string;
  source: DataSourceType;
  freshness: FreshnessState;
  errorMessage?: string | null;
}

export interface BlockchainOverviewResponse {
  provenance: ProvenanceMeta;
  headBlock: number;
  trackedContractsCount: number;
  activeTokensCount: number;
  uniqueAssetsCount?: number;
  uniqueTranchesCount?: number;
  checkpoint: {
    scopeKey: string;
    lastIndexedBlock: string;
    lastObservedBlock: string;
    lagBlocks: number;
    status: string;
    lastError: string | null;
    lastRunAt: string | null;
  } | null;
}

export interface TokenAnalyticsItem {
  address: string;
  assetId?: string | null;
  assetTitle?: string | null;
  productId?: string | null;
  productName?: string | null;
  symbol: string | null;
  name: string | null;
  decimals: number;
  totalSupplyRaw: string;
  mintedRaw: string;
  burnedRaw: string;
  transferCount: number;
  provenance: ProvenanceMeta;
}

export interface TokenFlowAnalyticsItem extends TokenAnalyticsItem {
  vaultCustodyRaw?: string;
  marketplaceCustodyRaw?: string;
  estimatedFreeFloatRaw?: string;
  indexedInvestorCount?: number;
}

export interface TrancheContractRef {
  address: string;
  label: string;
  contractType?: string;
}

export interface TrancheTokenMetrics {
  address: string;
  name: string;
  symbol: string | null;
  decimals: number;
  totalSupplyRaw: string;
  mintedRaw: string;
  burnedRaw: string;
  transferCount: number;
  marketplaceCustodyRaw: string;
  vaultCustodyRaw: string;
  estimatedFreeFloatRaw: string;
}

export interface TrancheNode {
  productId: string | null;
  productName: string;
  token: TrancheTokenMetrics | null;
  vaults: TrancheContractRef[];
  governance: TrancheContractRef[];
  otherContracts: TrancheContractRef[];
}

export interface AssetHierarchyNode {
  assetId: string | null;
  assetTitle: string;
  trancheCount: number;
  tranches: TrancheNode[];
}

export interface ProtocolContractItem {
  address: string;
  contractType: string;
  label: string;
  source: string;
  deploymentBlock: string | null;
}

export interface BlockchainTranchesResponse {
  provenance: ProvenanceMeta;
  assetCount: number;
  trancheCount: number;
  assets: AssetHierarchyNode[];
  protocolContracts: ProtocolContractItem[];
}

export interface TrackedContractItem {
  address: string;
  contractType: string;
  label: string;
  source: string;
  assetId?: string | null;
  assetTitle?: string | null;
  productId?: string | null;
  productName?: string | null;
  deploymentBlock: string | null;
  isActive: boolean;
  nativeBalanceWei?: string;
  tokenBalances?: Array<{
    tokenAddress: string;
    symbol: string | null;
    decimals: number;
    balanceRaw: string;
  }>;
}

export interface MarketplaceListingItem {
  listingId: string;
  seller: string | null;
  tokenAddress: string | null;
  paymentToken: string | null;
  initialAmountRaw: string | null;
  onChainAmountRaw: string | null;
  pricePerUnitRaw: string | null;
  active: boolean | null;
  lastEventType: string;
  lastTxHash: string | null;
  lastBlockNumber: string | null;
}

export interface IndexerHealthResponse {
  provenance: ProvenanceMeta;
  rpcReachable: boolean;
  rpcLatencyMs: number | null;
  checkpoints: Array<{
    scopeKey: string;
    lastIndexedBlock: string;
    lastObservedBlock: string;
    lagBlocks: number;
    status: string;
    lastError: string | null;
    lastRunAt: string | null;
  }>;
}

export interface ReconciliationFindingItem {
  id: number;
  category: string;
  subjectKey: string;
  web2Value: string | null;
  web3Value: string | null;
  deltaRaw: string | null;
  status: string;
  txHash: string | null;
  notes: string | null;
  comparedAt: string;
}

export interface UnifiedExplorerRow {
  id: string;
  kind: "CHAIN_EVENT" | "AUDIT_LOG";
  txHash: string | null;
  targetId: string | null;
  title: string;
  contractName?: string | null;
  blockNumber?: number | string | null;
  status: ExplorerTxStatus;
  createdAt: string;
}
