import React from "react";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import AssetsPage from "./assets/page";
import AssetDetailPage from "./assets/[id]/page";
import InvestmentPanel from "./components/assets/detail/InvestmentPanel";
import { investApi } from "@/app/integrations/api/invest";
import api from "@/app/integrations/lib/axios";
import { useAppWallet } from "@/app/integrations/context/WalletContext";
import { useAlert } from "@/app/integrations/Alert/AlertContext";

const mockPush = jest.fn();
const mockGetParam = jest.fn();
let mockRouteParams: Record<string, string> = { id: "asset-101" };

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
  useParams: () => mockRouteParams,
  useSearchParams: () => ({ get: mockGetParam }),
}));

jest.mock("@/app/integrations/api/invest", () => ({
  investApi: {
    getWalletBalance: jest.fn(),
    checkInvestmentStatus: jest.fn(),
    createInvestmentIntent: jest.fn(),
    submitOffChainInvestment: jest.fn(),
    submitOnChainTxHash: jest.fn(),
    failInvestmentIntent: jest.fn(),
  },
}));

jest.mock("@/app/integrations/lib/axios", () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
  },
}));

jest.mock("@/app/integrations/context/WalletContext", () => ({
  useAppWallet: jest.fn(),
}));

jest.mock("@/app/integrations/Alert/AlertContext", () => ({
  useAlert: jest.fn(),
}));

jest.mock("./components/assets/AssetFilters", () => ({
  __esModule: true,
  default: ({
    onFilterChange,
  }: {
    onFilterChange: (f: { type: string; roi: string; tenure: string }) => void;
  }) => (
    <button
      type="button"
      onClick={() =>
        onFilterChange({
          type: "Real Estate",
          roi: "12%+",
          tenure: "24m",
        })
      }
    >
      Apply Real Estate Filter
    </button>
  ),
}));

jest.mock("./components/assets/AssetGrid", () => ({
  __esModule: true,
  default: ({
    filters,
  }: {
    filters: { type: string; roi: string; tenure: string };
  }) => (
    <div data-testid="asset-grid">
      Filters: {filters.type}|{filters.roi}|{filters.tenure}
    </div>
  ),
}));

jest.mock("./components/assets/detail/AssetHero", () => ({
  __esModule: true,
  default: ({ title }: { title: string }) => <h1>{title}</h1>,
}));

jest.mock("./components/assets/detail/AssetStats", () => ({
  __esModule: true,
  default: ({ minInvest, roi }: { minInvest: string; roi: string }) => (
    <div data-testid="asset-stats">
      {roi} — {minInvest}
    </div>
  ),
}));

jest.mock("./components/assets/detail/AssetTabs", () => ({
  __esModule: true,
  default: ({
    asset,
  }: {
    asset: { activeProduct?: { productName?: string } };
  }) => (
    <div data-testid="asset-tabs">
      Active Tab Product: {asset?.activeProduct?.productName ?? "none"}
    </div>
  ),
}));

jest.mock("./components/assets/detail/TrustSignals", () => ({
  __esModule: true,
  default: () => <div data-testid="trust-signals">Trust Signals</div>,
}));

jest.mock("./components/assets/detail/OnChainTelemetryBar", () => ({
  __esModule: true,
  default: ({ symbol }: { symbol?: string }) => (
    <div data-testid="telemetry-bar">Symbol: {symbol}</div>
  ),
}));

jest.mock("./components/assets/detail/loading", () => ({
  __esModule: true,
  default: () => <div>Loading Asset Detail...</div>,
}));

jest.mock("./components/assets/detail/ModalSucces", () => ({
  __esModule: true,
  default: ({ amount, onClose }: { amount: number; onClose: () => void }) => (
    <div data-testid="modal-success">
      <span>Success Amount: {amount}</span>
      <button type="button" onClick={onClose}>
        Go to Portfolio
      </button>
    </div>
  ),
}));

const mockedInvestApi = investApi as jest.Mocked<typeof investApi>;
const mockedApiGet = api.get as jest.Mock;
const mockedUseAppWallet = useAppWallet as jest.Mock;
const mockedUseAlert = useAlert as jest.Mock;
const showAlertMock = jest.fn();

describe("Investor Assets & Investment Flow", () => {
  let fetchMock: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
    mockRouteParams = { id: "asset-101" };
    mockGetParam.mockReturnValue(null);
    process.env.NEXT_PUBLIC_API_URL = "https://api.remzik.test";

    fetchMock = jest.fn();
    global.fetch = fetchMock as unknown as typeof fetch;

    mockedUseAppWallet.mockReturnValue({
      userWalletAddress: "0x1234567890abcdef1234567890abcdef12345678",
    });
    mockedUseAlert.mockReturnValue({ showAlert: showAlertMock });
    mockedInvestApi.getWalletBalance.mockResolvedValue({
      availableBalance: 50000,
    });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("updates AssetGrid filters when AssetFilters changes", () => {
    render(<AssetsPage />);
    expect(screen.getByTestId("asset-grid")).toHaveTextContent(
      "Filters: All Asset Types|Any ROI|Any Tenure",
    );

    fireEvent.click(screen.getByText("Apply Real Estate Filter"));
    expect(screen.getByTestId("asset-grid")).toHaveTextContent(
      "Filters: Real Estate|12%+|24m",
    );
  });

  it("loads asset detail, switches tranches, and updates stats/tabs", async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        id: "asset-101",
        title: "Jeddah Logistics Hub",
        description: "Prime warehouse vault",
        expectedYield: 10,
        totalValue: 1000000,
        tokenSupply: 1000,
        galleryImages: [],
        type: "Industrial",
        tenure: 18,
        symbol: "JLH",
        products: [
          {
            id: "tranche-a",
            productName: "Senior Tranche A",
            offeringStructure: "Mudarabah",
            minimumInvestment: 5000,
            durationMonths: 12,
            expectedYield: 9,
            offeringStatus: "ACTIVE",
            tokenAddress: "0xtokenA",
          },
          {
            id: "tranche-b",
            productName: "Growth Tranche B",
            offeringStructure: "Murabaha",
            minimumInvestment: 10000,
            durationMonths: 24,
            expectedYield: 14,
            offeringStatus: "ACTIVE",
            tokenAddress: "0xtokenB",
          },
        ],
      }),
    });

    render(<AssetDetailPage />);
    expect(screen.getByText("Loading Asset Detail...")).toBeInTheDocument();

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "Jeddah Logistics Hub" }),
      ).toBeInTheDocument();
    });

    expect(screen.getByTestId("asset-stats")).toHaveTextContent(
      "9% — SAR 5,000.00",
    );

    fireEvent.click(screen.getByText("Growth Tranche B"));

    expect(screen.getByTestId("asset-stats")).toHaveTextContent(
      "14% — SAR 10,000.00",
    );
    expect(screen.getByTestId("asset-tabs")).toHaveTextContent(
      "Active Tab Product: Growth Tranche B",
    );
  });

  it("shows low balance state and disables Invest Now when wallet balance is below min", async () => {
    mockedInvestApi.getWalletBalance.mockResolvedValueOnce({
      availableBalance: 200,
    });

    render(
      <InvestmentPanel
        assetId="asset-101"
        productId="tranche-a"
        min={1000}
        roi={12}
        tenure={12}
        isTokenized={true}
        offeringStatus="ACTIVE"
      />,
    );

    await waitFor(() => {
      expect(screen.getByText("Top up Wallet to Invest")).toBeDisabled();
    });
  });

  it("creates on-chain intent, fetches privy token, submits tx hash, and polls until CONFIRMED", async () => {
    jest.useFakeTimers();
    mockedInvestApi.getWalletBalance.mockResolvedValueOnce({
      availableBalance: 25000,
    });
    mockedInvestApi.createInvestmentIntent.mockResolvedValueOnce({
      id: "intent-77",
      txPayload: { to: "0xvault", data: "0x" },
      expectedStablecoinAddress: "0xusdc",
      expectedStablecoinAmount: "1000",
    });
    mockedApiGet.mockResolvedValueOnce({
      data: { privyCustomToken: "privy-tok-1" },
    });
    mockedInvestApi.submitOnChainTxHash.mockResolvedValueOnce({
      status: "SUBMITTED",
    });
    mockedInvestApi.checkInvestmentStatus
      .mockResolvedValueOnce({ status: "PENDING_CHAIN" })
      .mockResolvedValueOnce({ status: "CONFIRMED" });

    render(
      <InvestmentPanel
        assetId="asset-101"
        productId="tranche-a"
        min={1000}
        roi={12}
        tenure={12}
        isTokenized={true}
        offeringStatus="ACTIVE"
      />,
    );

    await waitFor(() => {
      expect(screen.getByText("Invest Now")).not.toBeDisabled();
    });

    fireEvent.click(screen.getByText("Invest Now"));
    fireEvent.click(screen.getByText("Web3 On-Chain"));
    fireEvent.click(
      screen.getByRole("button", { name: "Sign On-Chain Vault Tx" }),
    );

    await waitFor(() => {
      expect(mockedInvestApi.createInvestmentIntent).toHaveBeenCalledWith(
        "asset-101",
        1000,
        "ON_CHAIN",
        "0x1234567890abcdef1234567890abcdef12345678",
        "tranche-a",
      );
      expect(mockedApiGet).toHaveBeenCalledWith("/auth/privy-token", {
        withCredentials: true,
      });
    });

    await act(async () => {
      window.dispatchEvent(
        new MessageEvent("message", {
          data: {
            type: "TX_SUCCESS",
            txHash: "0xhash999",
            investmentId: "intent-77",
          },
        }),
      );
    });

    await waitFor(() => {
      expect(mockedInvestApi.submitOnChainTxHash).toHaveBeenCalledWith(
        "intent-77",
        "0xhash999",
      );
      expect(showAlertMock).toHaveBeenCalledWith(
        "info",
        "On-chain transaction submitted. Verifying hash...",
      );
    });

    await act(async () => {
      jest.advanceTimersByTime(3000);
    });
    await act(async () => {
      jest.advanceTimersByTime(3000);
    });

    await waitFor(() => {
      expect(mockedInvestApi.checkInvestmentStatus).toHaveBeenCalledTimes(2);
      expect(screen.getByTestId("modal-success")).toHaveTextContent(
        "Success Amount: 1000",
      );
    });
  });
});
