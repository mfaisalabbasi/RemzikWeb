import api from "../lib/axios";
import { getOrgHeaders } from "./organization";

function partnerDocConfig(extraHeaders?: Record<string, string>) {
  return {
    withCredentials: true,
    headers: {
      ...getOrgHeaders(),
      ...(extraHeaders ?? {}),
    },
  };
}

export const uploadBusinessDocs = async (formData: FormData) => {
  try {
    const response = await api.post(
      "/partners/verify-business",
      formData,
      partnerDocConfig(),
    );
    return response.data;
  } catch (error: any) {
    console.error(
      "Business Doc Upload Error:",
      error.response?.data || error.message,
    );
    throw (
      error.response?.data || new Error("Failed to upload business documents")
    );
  }
};

export const getBusinessProfileStatus = async () => {
  try {
    const response = await api.get(
      "/partners/business-profile",
      partnerDocConfig(),
    );
    return response.data;
  } catch (error) {
    console.error("Status fetch error:", error);
    return { status: "UNVERIFIED" };
  }
};
