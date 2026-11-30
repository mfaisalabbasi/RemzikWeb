// integrations/api/invest.ts
import api from "../lib/axios";

export const investApi = {
  getWalletBalance: async () => {
    const response = await api.get("/wallet/me", { withCredentials: true });
    return response.data;
  },

  checkInvestmentStatus: async (investmentId: string) => {
    const response = await api.get(`/investments/${investmentId}/db-status`, {
      withCredentials: true,
    });
    return response.data;
  },

  createInvestmentIntent: async (
    assetId: string,
    amount: number,
    settlementMode: "OFF_CHAIN" | "ON_CHAIN",
    walletAddress: string,
    productId?: string,
  ) => {
    const response = await api.post(
      "/investments/intent",
      {
        assetId,
        ...(productId ? { productId } : {}),
        amount,
        settlementMode,
        walletAddress,
      },
      { withCredentials: true },
    );
    return response.data;
  },

  submitOffChainInvestment: async (
    assetId: string,
    amount: number,
    transactionId: string,
    productId?: string,
  ) => {
    const response = await api.post(
      "/investments",
      {
        assetId,
        ...(productId ? { productId } : {}),
        amount,
        transactionId,
        settlementMode: "OFF_CHAIN",
      },
      { withCredentials: true },
    );
    return response.data;
  },

  submitOnChainTxHash: async (investmentId: string, txHash: string) => {
    const response = await api.post(
      `/investments/${investmentId}/submit-tx`,
      { txHash },
      { withCredentials: true },
    );
    return response.data;
  },

  failInvestmentIntent: async (investmentId: string, reason?: string) => {
    const response = await api.post(
      `/investments/${investmentId}/fail`,
      {
        reason:
          reason ||
          "On-chain investment cancelled or failed before confirmation.",
      },
      { withCredentials: true },
    );
    return response.data;
  },
};
