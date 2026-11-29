export type ReviewGateStatus =
  | "DRAFT"
  | "PENDING_REVIEW"
  | "APPROVED"
  | "REJECTED";

export type OfferingStructureType =
  | "MURABAHA"
  | "MUSHARAKAH"
  | "IJARAH"
  | "SPV_NOTE";

export type EligibilityTierType =
  | "INSTITUTIONAL"
  | "QUALIFIED_INVESTORS"
  | "RETAIL_ELIGIBLE";

export type OfferingStatusType =
  | "DRAFT"
  | "PENDING_APPROVAL"
  | "APPROVED"
  | "ACTIVE"
  | "REJECTED"
  | "CLOSED";

export type AssetLifecycleStage =
  | "DRAFT"
  | "DUE_DILIGENCE"
  | "Compliance"
  | "Funding"
  | "APPROVED"
  | "ACTIVE_OFFERING"
  | "Completed"
  | "COMPLETED"
  | "Rejected";

export interface InvestmentProductDraft {
  id: string;
  assetId: string;
  productName: string;
  offeringStructure: OfferingStructureType;
  minimumInvestment: number;
  targetRaise: number;
  durationMonths: number;
  expectedYield: number;
  managementFeePercent: number;
  eligibilityTier: EligibilityTierType;
  riskDisclosureSummary: string;
  legalReviewStatus: ReviewGateStatus;
  shariahReviewStatus: ReviewGateStatus;
  offeringStatus: OfferingStatusType;
  symbol?: string | null;
  tokenSupply?: number | null;
  unitPrice?: number | null;
  tokenAddress?: string | null;
  governanceAddress?: string | null;
  treasuryAddress?: string | null;
  metadataHash?: string | null;
  createdAt?: string;
  updatedAt: string;
}

export interface PartnerAssetRecord {
  id: string;
  name: string;
  type: string;
  location?: string;
  assetSize?: number;
  totalValue?: number;
  stage: AssetLifecycleStage | string;
  status?: string;
  target: number;
  raised: number;
  roi: number;
  investors: number;
  productsCount?: number;
  products?: InvestmentProductDraft[];
  diligenceStatus?: ReviewGateStatus;
  legalReviewStatus?: ReviewGateStatus;
  shariahReviewStatus?: ReviewGateStatus;
}
