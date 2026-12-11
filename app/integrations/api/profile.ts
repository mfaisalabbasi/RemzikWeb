import api from "../lib/axios";
import { getOrgHeaders } from "./organization";

export interface PartnerProfileResponse {
  id: string;
  userId?: string;
  name?: string | null;
  fullName?: string | null;
  email?: string | null;
  phone?: string | null;
  role?: string | null;
  currency?: string | null;
  avatar?: string | null;
  kycStatus?: string | null;
  kycVerifiedAt?: string | null;
  organizationId?: string | null;
  organizationRole?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface PartnerProfileStatsResponse {
  totalAssets?: number;
  activeTranches?: number;
  totalFunded?: number;
  investorsCount?: number;
  pendingDistributions?: number;
  [key: string]: unknown;
}

export const getProfile = async (
  overrideOrgId?: string | null,
): Promise<PartnerProfileResponse> => {
  const res = await api.get("/partners/profile", {
    headers: getOrgHeaders(overrideOrgId),
    withCredentials: true,
  });
  return res.data as PartnerProfileResponse;
};

export const updateProfile = async (
  data: Record<string, unknown>,
  overrideOrgId?: string | null,
): Promise<PartnerProfileResponse> => {
  const res = await api.patch("/partners/profile", data, {
    headers: getOrgHeaders(overrideOrgId),
    withCredentials: true,
  });
  return res.data as PartnerProfileResponse;
};

export const getProfileStats = async (
  overrideOrgId?: string | null,
): Promise<PartnerProfileStatsResponse | null> => {
  const res = await api.get("/partners/profile/stats", {
    headers: getOrgHeaders(overrideOrgId),
    withCredentials: true,
  });
  return (res.data ?? null) as PartnerProfileStatsResponse | null;
};

export const uploadAvatar = async (
  file: File,
  overrideOrgId?: string | null,
): Promise<PartnerProfileResponse> => {
  const formData = new FormData();
  formData.append("file", file);

  const res = await api.post("/partners/profile/avatar", formData, {
    headers: {
      ...getOrgHeaders(overrideOrgId),
      "Content-Type": "multipart/form-data",
    },
    withCredentials: true,
  });

  return res.data as PartnerProfileResponse;
};
