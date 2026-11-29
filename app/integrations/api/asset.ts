/**
 * Remzik Partner API Integration
 * Standardized via Centralized Axios Instance
 */
import api from "../lib/axios";
import { getOrgHeaders } from "./organization";
import type {
  InvestmentProductDraft,
  ReviewGateStatus,
} from "@/app/integrations/types/asset-product";
import type { CreateInvestmentProductPayload } from "../../(app)/partner/assets/StructureProductModal";

export interface UpdateProductReviewPayload {
  legalReviewStatus?: ReviewGateStatus;
  shariahReviewStatus?: ReviewGateStatus;
  offeringStatus?: InvestmentProductDraft["offeringStatus"];
}

export interface TokenizeProductPayload {
  totalShares: number;
  sharePrice: number;
}

export interface PartnerScopeParams {
  productId?: string | null;
}

function partnerRequestConfig(extraHeaders?: Record<string, string>) {
  return {
    withCredentials: true,
    headers: {
      ...getOrgHeaders(),
      ...(extraHeaders ?? {}),
    },
  };
}

// --- ASSET SUBMISSION & CREATION ---

/**
 * Submits a new physical asset along with its verification and supporting documents via multipart/form-data.
 */
export const submitAsset = async (formData: FormData) => {
  const res = await api.post(
    "/assets",
    formData,
    partnerRequestConfig({
      "Content-Type": "multipart/form-data",
    }),
  );
  return res.data;
};

// --- INVESTMENT PRODUCT (TRANCHE) STRUCTURING, REVIEWS & TOKENIZATION ---

/**
 * Structures a new investment product / tranche on an APPROVED physical asset.
 */
export const createInvestmentProduct = async (
  assetId: string,
  payload: CreateInvestmentProductPayload,
) => {
  const res = await api.post(
    `/assets/${assetId}/products`,
    payload,
    partnerRequestConfig(),
  );
  return res.data;
};

/**
 * Fetches all investment products structured by the current partner.
 */
export const getPartnerInvestmentProducts = async () => {
  const res = await api.get("/products/partner", partnerRequestConfig());
  return res.data;
};

/**
 * Fetches all investment products / tranches linked to a specific asset.
 */
export const getProductsByAssetId = async (assetId: string) => {
  const res = await api.get(
    `/assets/${assetId}/products`,
    partnerRequestConfig(),
  );
  return res.data;
};

/**
 * Updates Legal & Islamic Finance review gate statuses (Admin).
 */
export const updateInvestmentProductReviews = async (
  productId: string,
  payload: UpdateProductReviewPayload,
) => {
  const res = await api.patch(
    `/products/${productId}/reviews`,
    payload,
    partnerRequestConfig(),
  );
  return res.data;
};

/**
 * Triggers smart contract pod deployment for an approved investment product (Admin).
 */
export const tokenizeInvestmentProduct = async (
  productId: string,
  payload: TokenizeProductPayload,
) => {
  const res = await api.post(
    `/tokenization/products/${productId}`,
    payload,
    partnerRequestConfig(),
  );
  return res.data;
};

// --- INCOME & DISTRIBUTION ACTIONS ---

/**
 * Sends the Revenue Report (Gross, Expenses, Period, and optional productId) to the backend.
 * Creates the AssetIncome record.
 */
export const submitAssetIncome = async (data: {
  assetId: string;
  productId?: string;
  grossAmount: number;
  expenses: number;
  period: string;
}) => {
  const res = await api.post(
    "/assets/income/report",
    data,
    partnerRequestConfig(),
  );
  return res.data;
};

/**
 * Triggers the distribution batch based on a specific Income Report ID (and optional productId).
 */
export const triggerDistributionFromIncome = async (
  incomeId: string,
  productId?: string,
) => {
  const res = await api.post(
    "/distributions/trigger-from-income",
    {
      incomeId,
      ...(productId ? { productId } : {}),
    },
    partnerRequestConfig(),
  );
  return res.data;
};

/**
 * Legacy/Alternative trigger (if still needed)
 */
export const triggerYieldDistribution = async (
  assetId: string,
  amount: number,
  productId?: string,
) => {
  const res = await api.post(
    `/partner/assets/${assetId}/distribute`,
    {
      amount,
      ...(productId ? { productId } : {}),
    },
    partnerRequestConfig(),
  );
  return res.data;
};

// --- DATA RETRIEVAL METHODS (GET) ---

export const getPerformance = async () => {
  const res = await api.get(
    "/assets/partner/performance",
    partnerRequestConfig(),
  );
  return res.data;
};

export const getPartnerKPI = async () => {
  const res = await api.get("/assets/partner/kpi", partnerRequestConfig());
  return res.data;
};

export const getLiveFundingAssets = async () => {
  const res = await api.get(
    "/assets/partner/live-funding",
    partnerRequestConfig(),
  );
  return res.data;
};

export const getFundingTable = async () => {
  const res = await api.get(
    "/assets/partner/funding-table",
    partnerRequestConfig(),
  );
  return res.data;
};

export const getRecentActivity = async () => {
  const res = await api.get(
    "/assets/partner/recent-activity",
    partnerRequestConfig(),
  );
  return res.data;
};

export const getPartnerAssets = async () => {
  const res = await api.get("/assets/partner/assets", partnerRequestConfig());
  return res.data;
};

export const getPartnerInvestors = async (params?: PartnerScopeParams) => {
  const query = params?.productId
    ? `?productId=${encodeURIComponent(String(params.productId))}`
    : "";
  const res = await api.get(
    `/assets/partner/investors${query}`,
    partnerRequestConfig(),
  );
  return Array.isArray(res.data)
    ? res.data
    : res.data?.investors || res.data?.data || [];
};

export const getWithdrawals = async (params?: PartnerScopeParams) => {
  const query = params?.productId
    ? `?productId=${encodeURIComponent(String(params.productId))}`
    : "";
  const res = await api.get(
    `/assets/partner/withdrawals${query}`,
    partnerRequestConfig(),
  );
  return Array.isArray(res.data)
    ? res.data
    : res.data?.withdrawals || res.data?.data || [];
};

export const getPartnerFunding = async (params?: PartnerScopeParams) => {
  const query = params?.productId
    ? `?productId=${encodeURIComponent(String(params.productId))}`
    : "";
  const res = await api.get(
    `/assets/partner/funding${query}`,
    partnerRequestConfig(),
  );
  return Array.isArray(res.data)
    ? res.data
    : res.data?.funding || res.data?.data || [];
};

export const getPartnerDocuments = async () => {
  const res = await api.get(
    "/assets/partner/documents",
    partnerRequestConfig(),
  );
  return res.data;
};

export const getPartnerDistribution = async () => {
  const res = await api.get(
    "/assets/partner/distributions",
    partnerRequestConfig(),
  );
  return res.data;
};

/**
 * Plural version kept for backward compatibility if needed elsewhere
 */
export const getPartnerDistributions = async () => {
  const res = await api.get(
    "/assets/partner/distributions",
    partnerRequestConfig(),
  );
  return res.data;
};
