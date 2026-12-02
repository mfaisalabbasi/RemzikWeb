import axios from "axios";
import api from "../lib/axios";
import {
  approveDistribution,
  approveInvestorKyc,
  getAdminDashboardStats,
  getBroadcasts,
  getComplianceStatus,
  getLiquidityMonitor,
  getPendingBatches,
  getPipelineSnapshot,
  getUrgentQueue,
  postBroadcast,
  rejectDistribution,
  rejectInvestorKyc,
  toggleInvestorFreeze,
  togglePartnerFreezeApi,
  updateKycStatusApi,
  updatePartnerStatusApi,
} from "./admin";
import {
  createInvestmentProduct,
  getFundingTable,
  getLiveFundingAssets,
  getPartnerDistribution,
  getPartnerDistributions,
  getPartnerDocuments,
  getPartnerFunding,
  getPartnerInvestmentProducts,
  getPartnerInvestors,
  getPartnerKPI,
  getPerformance,
  getProductsByAssetId,
  getRecentActivity,
  getWithdrawals,
  submitAsset,
  submitAssetIncome,
  tokenizeInvestmentProduct,
  triggerDistributionFromIncome,
  triggerYieldDistribution,
  updateInvestmentProductReviews,
} from "./asset";
import {
  getCurrentUser,
  login,
  logout,
  provisionWallet,
  registerWithKyc,
  requestPasswordReset,
  resetPasswordWithToken,
  signup,
} from "./auth";
import { investApi } from "./invest";
import { getDashboardStats, getPortfolio } from "./investor";
import {
  getMyOrganization,
  getOrgHeaders,
  getStoredOrganizationId,
  leaveOrganization,
  selectOrganizationContext,
  setStoredOrganizationId,
} from "./organization";
import { getBusinessProfileStatus, uploadBusinessDocs } from "./partner";
import {
  getProfile,
  getProfileStats,
  updateProfile,
  uploadAvatar,
} from "./profile";
import {
  getFundingTable as getWalletModuleFundingTable,
  getLiveFundingAssets as getWalletModuleLiveFundingAssets,
  getPartnerKPI as getWalletModulePartnerKPI,
  getPerformance as getWalletModulePerformance,
  getRecentActivity as getWalletModuleRecentActivity,
  getWalletData,
  getWalletTransactions,
} from "./wallet";

jest.mock("../lib/axios", () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
    patch: jest.fn(),
  },
}));

jest.mock("axios", () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
  },
}));

const mockedApi = api as unknown as {
  get: jest.Mock;
  post: jest.Mock;
  patch: jest.Mock;
};

const mockedAxios = axios as unknown as {
  get: jest.Mock;
  post: jest.Mock;
};

describe("Remzik Web — app/integrations/api full suite", () => {
  const originalEnv = process.env;
  let fetchMock: jest.Mock;

  beforeEach(() => {
    window.localStorage.clear();
    jest.clearAllMocks();
    process.env = {
      ...originalEnv,
      NEXT_PUBLIC_API_URL: "https://api.remzik.test",
    };
    fetchMock = jest.fn();
    global.fetch = fetchMock as unknown as typeof fetch;
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  function mockFetchJson(payload: unknown, ok = true, status = 200) {
    fetchMock.mockResolvedValueOnce({
      ok,
      status,
      text: jest.fn().mockResolvedValue(JSON.stringify(payload)),
      json: jest.fn().mockResolvedValue(payload),
    });
  }

  describe("1. organization.ts — Organization context & x-organization-id header", () => {
    it("persists and clears active organization ID in localStorage", () => {
      expect(getStoredOrganizationId()).toBeNull();
      expect(getOrgHeaders()).toEqual({});

      setStoredOrganizationId("org-123");
      expect(getStoredOrganizationId()).toBe("org-123");
      expect(getOrgHeaders()).toEqual({ "x-organization-id": "org-123" });

      setStoredOrganizationId(null);
      expect(getStoredOrganizationId()).toBeNull();
      expect(getOrgHeaders()).toEqual({});
    });

    it("selects organization context and sends x-organization-id header", async () => {
      mockedApi.post.mockResolvedValueOnce({ data: { ok: true } });

      await selectOrganizationContext("org-456");

      expect(getStoredOrganizationId()).toBe("org-456");
      expect(mockedApi.post).toHaveBeenCalledWith(
        "/partners/organization/context/select",
        { organizationId: "org-456" },
        { headers: { "x-organization-id": "org-456" } },
      );
    });

    it("updates stored organization ID on getMyOrganization and leaveOrganization", async () => {
      mockedApi.get.mockResolvedValueOnce({
        data: {
          organization: { id: "org-900", legalName: "Al Hamdaniyah RWA" },
          currentRole: "ORG_ADMIN",
          currentMemberId: "mem-1",
        },
      });

      const me = await getMyOrganization();
      expect(me?.organization.id).toBe("org-900");
      expect(getStoredOrganizationId()).toBe("org-900");

      mockedApi.post.mockResolvedValueOnce({
        data: {
          leftOrganizationId: "org-900",
          status: "LEFT",
          nextOrganizationId: "org-901",
          nextRole: "FINANCE",
        },
      });

      const left = await leaveOrganization();
      expect(left.nextOrganizationId).toBe("org-901");
      expect(getStoredOrganizationId()).toBe("org-901");
    });
  });

  describe("2. invest.ts — Investor investment API integration", () => {
    it("creates investment intent, submits tx hash, checks status, and records failure reason", async () => {
      mockedApi.post.mockResolvedValueOnce({
        data: { id: "inv-intent-1", signingSessionId: "sess-1" },
      });

      const intent = await investApi.createInvestmentIntent(
        "asset-10",
        1000,
        "ON_CHAIN",
        "0x1111111111111111111111111111111111111111",
        "tranche-1",
      );
      expect(intent.id).toBe("inv-intent-1");
      expect(mockedApi.post).toHaveBeenCalledWith(
        "/investments/intent",
        {
          assetId: "asset-10",
          productId: "tranche-1",
          amount: 1000,
          settlementMode: "ON_CHAIN",
          walletAddress: "0x1111111111111111111111111111111111111111",
        },
        { withCredentials: true },
      );

      mockedApi.post.mockResolvedValueOnce({ data: { status: "SUBMITTED" } });
      await investApi.submitOnChainTxHash("inv-intent-1", "0xabc123");
      expect(mockedApi.post).toHaveBeenCalledWith(
        "/investments/inv-intent-1/submit-tx",
        { txHash: "0xabc123" },
        { withCredentials: true },
      );

      mockedApi.get.mockResolvedValueOnce({
        data: { status: "PENDING_CHAIN" },
      });
      const statusRes = await investApi.checkInvestmentStatus("inv-intent-1");
      expect(statusRes).toEqual({ status: "PENDING_CHAIN" });
      expect(mockedApi.get).toHaveBeenCalledWith(
        "/investments/inv-intent-1/db-status",
        { withCredentials: true },
      );

      mockedApi.post.mockResolvedValueOnce({ data: { status: "FAILED" } });
      await investApi.failInvestmentIntent("inv-intent-1");
      expect(mockedApi.post).toHaveBeenCalledWith(
        "/investments/inv-intent-1/fail",
        {
          reason:
            "On-chain investment cancelled or failed before confirmation.",
        },
        { withCredentials: true },
      );

      mockedApi.post.mockResolvedValueOnce({ data: { id: "off-1" } });
      await investApi.submitOffChainInvestment("asset-10", 500, "wire-ref-9");
      expect(mockedApi.post).toHaveBeenCalledWith(
        "/investments",
        {
          assetId: "asset-10",
          amount: 500,
          transactionId: "wire-ref-9",
          settlementMode: "OFF_CHAIN",
        },
        { withCredentials: true },
      );

      mockedApi.get.mockResolvedValueOnce({ data: { balance: 25000 } });
      const bal = await investApi.getWalletBalance();
      expect(bal).toEqual({ balance: 25000 });
    });
  });

  describe("3. partner.ts — Partner KYB business docs & verification status", () => {
    it("fetches business profile status with org header and falls back to UNVERIFIED on error", async () => {
      setStoredOrganizationId("org-doc-1");
      mockedAxios.get.mockResolvedValueOnce({
        data: { status: "VERIFIED", hasCr: true, hasTax: true },
      });

      const status = await getBusinessProfileStatus();
      expect(status).toEqual({ status: "VERIFIED", hasCr: true, hasTax: true });
      expect(mockedAxios.get).toHaveBeenCalledWith(
        expect.stringContaining("/partners/business-profile"),
        {
          withCredentials: true,
          headers: { "x-organization-id": "org-doc-1" },
        },
      );

      mockedAxios.get.mockRejectedValueOnce(new Error("Network down"));
      expect(await getBusinessProfileStatus()).toEqual({
        status: "UNVERIFIED",
      });
    });

    it("uploads business docs with multipart FormData and rethrows backend error payload", async () => {
      const form = new FormData();
      mockedAxios.post.mockResolvedValueOnce({ data: { uploaded: true } });
      expect(await uploadBusinessDocs(form)).toEqual({ uploaded: true });

      const backendErr = { message: "CR number invalid" };
      mockedAxios.post.mockRejectedValueOnce({
        response: { data: backendErr },
        message: "Request failed",
      });
      await expect(uploadBusinessDocs(new FormData())).rejects.toEqual(
        backendErr,
      );
    });
  });

  describe("4. asset.ts — Partner assets, products, distributions & analytics", () => {
    it("attaches x-organization-id and withCredentials on partner asset/product requests", async () => {
      setStoredOrganizationId("org-partner-1");
      mockedApi.post.mockResolvedValueOnce({ data: { id: "prod-1" } });

      await createInvestmentProduct("asset-1", {
        name: "Tranche A",
      } as never);

      expect(mockedApi.post).toHaveBeenCalledWith(
        "/assets/asset-1/products",
        { name: "Tranche A" },
        {
          withCredentials: true,
          headers: { "x-organization-id": "org-partner-1" },
        },
      );
    });

    it("encodes productId query param and normalizes non-array responses", async () => {
      mockedApi.get.mockResolvedValueOnce({
        data: { investors: [{ id: "inv-1" }] },
      });
      expect(await getPartnerInvestors({ productId: "p 1/2" })).toEqual([
        { id: "inv-1" },
      ]);
      expect(mockedApi.get).toHaveBeenCalledWith(
        "/assets/partner/investors?productId=p%201%2F2",
        { withCredentials: true, headers: {} },
      );

      mockedApi.get.mockResolvedValueOnce({ data: null });
      expect(await getPartnerFunding()).toEqual([]);

      mockedApi.get.mockResolvedValueOnce({
        data: { withdrawals: [{ id: "w-1" }] },
      });
      expect(await getWithdrawals({ productId: "prod-9" })).toEqual([
        { id: "w-1" },
      ]);
    });

    it("submits FormData assets, reviews, tokenization, income, distributions, and GET analytics", async () => {
      const form = new FormData();
      mockedApi.post.mockResolvedValueOnce({ data: { id: "asset-new" } });
      await submitAsset(form);

      mockedApi.patch.mockResolvedValueOnce({ data: { updated: true } });
      await updateInvestmentProductReviews("prod-1", {
        legalReviewStatus: "APPROVED" as never,
      });

      mockedApi.post.mockResolvedValueOnce({ data: { tx: "0xtoken" } });
      await tokenizeInvestmentProduct("prod-1", {
        totalShares: 1000,
        sharePrice: 100,
      });

      mockedApi.post.mockResolvedValueOnce({ data: { id: "inc-10" } });
      await submitAssetIncome({
        assetId: "asset-1",
        grossAmount: 50000,
        expenses: 10000,
        period: "2026-11",
      });

      mockedApi.post.mockResolvedValueOnce({ data: { batchId: "b-1" } });
      await triggerDistributionFromIncome("inc-10", "prod-1");

      mockedApi.post.mockResolvedValueOnce({ data: { distributed: true } });
      await triggerYieldDistribution("asset-1", 12000);

      mockedApi.get.mockResolvedValue({ data: [] });
      await getPartnerInvestmentProducts();
      await getProductsByAssetId("asset-2");
      await getPerformance();
      await getPartnerKPI();
      await getLiveFundingAssets();
      await getFundingTable();
      await getRecentActivity();
      await getPartnerDocuments();
      await getPartnerDistribution();
      await getPartnerDistributions();

      expect(mockedApi.get).toHaveBeenCalledTimes(10);
    });
  });

  describe("5. auth.ts — Authentication, KYC signup, wallet provisioning & reset", () => {
    it("calls signup, login, current user, logout, and wallet provisioning", async () => {
      mockedApi.post.mockResolvedValueOnce({ data: { ok: true } });
      await signup({
        email: "faisal@remzik.test",
        phone: "+966500000000",
        password: "SecretPassword123!",
      });
      expect(mockedApi.post).toHaveBeenCalledWith(
        "/auth/signup",
        {
          email: "faisal@remzik.test",
          phone: "+966500000000",
          password: "SecretPassword123!",
        },
        { withCredentials: true },
      );

      const loginPayload = {
        user: {
          id: "u-1",
          email: "faisal@remzik.test",
          phone: "+966500000000",
          role: "PARTNER" as const,
        },
        message: "Logged in",
      };
      mockedApi.post.mockResolvedValueOnce({ data: loginPayload });
      const loggedIn = await login({
        email: "faisal@remzik.test",
        password: "SecretPassword123!",
      });
      expect(loggedIn).toEqual(loginPayload);

      mockedApi.get.mockResolvedValueOnce({
        data: { user: { id: "u-1", role: "PARTNER" } },
      });
      await getCurrentUser();
      expect(mockedApi.get).toHaveBeenCalledWith("/auth/me", {
        withCredentials: true,
      });

      mockedApi.post.mockResolvedValueOnce({
        data: { walletAddress: "0xwallet" },
      });
      await provisionWallet();
      expect(mockedApi.post).toHaveBeenCalledWith(
        "/auth/provision-wallet",
        {},
        { withCredentials: true },
      );

      mockedApi.post.mockResolvedValueOnce({ data: { loggedOut: true } });
      await logout();
      expect(mockedApi.post).toHaveBeenCalledWith(
        "/auth/logout",
        {},
        { withCredentials: true },
      );
    });

    it("submits multipart KYC registration without manual Content-Type and handles password reset", async () => {
      const kycForm = new FormData();
      mockedApi.post.mockResolvedValueOnce({ data: { registered: true } });
      await registerWithKyc(kycForm);
      expect(mockedApi.post).toHaveBeenCalledWith(
        "/users/register-with-kyc",
        kycForm,
        { withCredentials: true },
      );

      mockedApi.post.mockResolvedValueOnce({ data: { sent: true } });
      await requestPasswordReset("faisal@remzik.test");
      expect(mockedApi.post).toHaveBeenCalledWith(
        "/users/forgot-password",
        { email: "faisal@remzik.test" },
        { withCredentials: true },
      );

      mockedApi.post.mockResolvedValueOnce({ data: { reset: true } });
      await resetPasswordWithToken({
        email: "faisal@remzik.test",
        token: "tok-123",
        newPassword: "NewPassword456!",
      });
      expect(mockedApi.post).toHaveBeenCalledWith(
        "/users/reset-password",
        {
          email: "faisal@remzik.test",
          token: "tok-123",
          newPassword: "NewPassword456!",
        },
        { withCredentials: true },
      );
    });
  });

  describe("6. admin.ts — Admin analytics, distributions & governance", () => {
    it("fetches admin endpoints with credentials and no-store cache", async () => {
      mockFetchJson({ stats: 1 });
      await getAdminDashboardStats();
      mockFetchJson([]);
      await getUrgentQueue();
      mockFetchJson({});
      await getPipelineSnapshot();
      mockFetchJson({});
      await getComplianceStatus();
      mockFetchJson({});
      await getLiquidityMonitor();
      mockFetchJson([]);
      await getBroadcasts();
      mockFetchJson([]);
      await getPendingBatches();

      expect(fetchMock).toHaveBeenCalledTimes(7);
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining("/analytics/admin"),
        expect.objectContaining({
          method: "GET",
          credentials: "include",
          cache: "no-store",
        }),
      );
    });

    it("posts/patches admin actions and throws backend message on non-ok responses", async () => {
      mockFetchJson({ created: true });
      await postBroadcast({
        title: "Maintenance",
        message: "Scheduled window",
        target: "ALL",
      });
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining("/admin/broadcasts"),
        expect.objectContaining({ method: "POST", credentials: "include" }),
      );

      mockFetchJson({ approved: true });
      await approveDistribution("batch-1");
      mockFetchJson({ rejected: true });
      await rejectDistribution("batch-2", "Mismatch");
      mockFetchJson({ kyc: "APPROVED" });
      await approveInvestorKyc("inv-1");
      mockFetchJson({ kyc: "REJECTED" });
      await rejectInvestorKyc("inv-2", "Incomplete ID");
      mockFetchJson({ frozen: true });
      await toggleInvestorFreeze("inv-3", "Compliance review");
      mockFetchJson({ status: "ACTIVE" });
      await updatePartnerStatusApi("part-1", "ACTIVE", "Verified");
      mockFetchJson({ kyc: "VERIFIED" });
      await updateKycStatusApi("kyc-1", "VERIFIED");
      mockFetchJson({ frozen: false });
      await togglePartnerFreezeApi("part-2", "Cleared");

      mockFetchJson({ message: "Forbidden action" }, false, 403);
      await expect(approveDistribution("batch-bad")).rejects.toThrow(
        "Forbidden action",
      );
    });
  });

  describe("7. investor.ts & profile.ts — Investor & Partner profile endpoints", () => {
    it("fetches investor dashboard stats and portfolio with credentials", async () => {
      mockFetchJson({ invested: 50000 });
      const stats = await getDashboardStats();
      expect(stats).toEqual({ invested: 50000 });

      mockFetchJson({ holdings: [] });
      const portfolio = await getPortfolio();
      expect(portfolio).toEqual({ holdings: [] });

      mockFetchJson({}, false, 500);
      await expect(getDashboardStats()).rejects.toThrow(
        "Failed to fetch investor dashboard stats",
      );
    });

    it("manages partner profile, stats, updates, and avatar upload", async () => {
      mockFetchJson({ id: "prof-1" });
      expect(await getProfile()).toEqual({ id: "prof-1" });

      mockFetchJson({ updated: true });
      await updateProfile({ bio: "Jeddah RWA partner" });
      expect(fetchMock).toHaveBeenCalledWith(
        "https://api.remzik.test/partners/profile",
        expect.objectContaining({
          method: "PATCH",
          credentials: "include",
        }),
      );

      mockFetchJson({ assetsCount: 4 });
      expect(await getProfileStats()).toEqual({ assetsCount: 4 });

      const avatarFile = new File(["img"], "avatar.png", { type: "image/png" });
      mockFetchJson({ url: "https://cdn.remzik.test/avatar.png" });
      const avatarRes = await uploadAvatar(avatarFile);
      expect(avatarRes.url).toBe("https://cdn.remzik.test/avatar.png");
    });
  });

  describe("8. wallet.ts — Wallet data, transactions & partner analytics exports", () => {
    it("fetches wallet balance and transactions with cache-busting query param", async () => {
      mockFetchJson({ usdc: 12500 });
      const wallet = await getWalletData();
      expect(wallet).toEqual({ usdc: 12500 });
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringMatching(/\/wallet\/me\?t=\d+$/),
        expect.objectContaining({ method: "GET", credentials: "include" }),
      );

      mockFetchJson({ transactions: [{ id: "tx-1" }] });
      const txs = await getWalletTransactions();
      expect(txs).toEqual({ transactions: [{ id: "tx-1" }] });
    });

    it("calls wallet-module partner helpers and returns mock activity array", async () => {
      mockFetchJson({ tvl: 1000000 });
      await getWalletModulePartnerKPI();
      mockFetchJson([]);
      await getWalletModuleLiveFundingAssets();
      mockFetchJson([]);
      await getWalletModuleFundingTable();
      mockFetchJson({});
      await getWalletModulePerformance();

      const activity = await getWalletModuleRecentActivity();
      expect(activity.length).toBe(3);
      expect(activity[0].investorName).toBe("Omar Al-Farsi");
    });
  });
});
