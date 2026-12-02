import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import PortfolioPage from "./portfolio/page";
import InvestmentCard from "./components/portfolio/InvestmentCard";
import PortfolioSummary from "./components/portfolio/PortfolioSummary";
import { getDashboardStats } from "@/app/integrations/api/investor";

const mockPush = jest.fn();

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
}));

jest.mock("@/app/integrations/api/investor", () => ({
  getDashboardStats: jest.fn(),
}));

const mockedGetDashboardStats = getDashboardStats as jest.Mock;

describe("Investor Portfolio Module", () => {
  let fetchMock: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.NEXT_PUBLIC_API_URL = "https://api.remzik.test";
    fetchMock = jest.fn();
    global.fetch = fetchMock as unknown as typeof fetch;
  });

  it("loads PortfolioPage & InvestmentList, normalizes tranches, and filters via search", async () => {
    fetchMock.mockImplementation(async (url: string) => {
      if (String(url).endsWith("/investors/profile")) {
        return {
          ok: true,
          json: async () => ({
            totalInvested: 100000,
            portfolioValue: 112500,
            totalProfit: 12500,
            investments: [
              {
                id: "inv-10",
                assetId: "asset-jeddah-1",
                assetTitle: "Jeddah Logistics Hub",
                productId: "tranche-senior",
                trancheName: "Jeddah Logistics Hub — Senior Tranche",
                amountInvested: 60000,
                roi: 12.5,
                status: "CONFIRMED",
              },
              {
                id: "inv-11",
                assetId: "asset-riyadh-2",
                assetTitle: "Riyadh Commercial Vault",
                productId: null,
                productName: "Core Yield",
                amountInvested: 40000,
                roi: 9,
                status: "PENDING",
              },
            ],
          }),
        };
      }

      if (String(url).includes("/db-status")) {
        return {
          ok: true,
          json: async () => ({ status: "TOKENIZED" }),
        };
      }

      return { ok: true, json: async () => ({}) };
    });

    render(<PortfolioPage />);

    expect(screen.getByText("Syncing Remzik Ledger...")).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText("Jeddah Logistics Hub")).toBeInTheDocument();
      expect(screen.getByText("Riyadh Commercial Vault")).toBeInTheDocument();
    });

    // Ribbon metrics
    expect(screen.getByText("SAR 100,000")).toBeInTheDocument();
    expect(screen.getByText("SAR 112,500")).toBeInTheDocument();
    expect(screen.getByText("+ SAR 12,500")).toBeInTheDocument();

    // Normalized tranche label
    expect(screen.getByText("Tranche: Senior Tranche")).toBeInTheDocument();

    // Live DB status updates both cards to TOKENIZED
    await waitFor(() => {
      expect(screen.getAllByText("TOKENIZED")).toHaveLength(2);
    });

    // Search filtering
    const searchInput = screen.getByPlaceholderText(
      "Search by asset or tranche...",
    );
    fireEvent.change(searchInput, { target: { value: "Senior" } });
    expect(screen.getByText("Jeddah Logistics Hub")).toBeInTheDocument();
    expect(
      screen.queryByText("Riyadh Commercial Vault"),
    ).not.toBeInTheDocument();

    // Clear search to restore both items
    fireEvent.change(searchInput, { target: { value: "" } });
    expect(screen.getByText("Riyadh Commercial Vault")).toBeInTheDocument();
  });

  it("navigates to asset detail with productId query param when available", async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ status: "CONFIRMED" }),
    });

    render(
      <InvestmentCard
        investment={{
          id: "inv-20",
          assetId: "asset-55",
          assetTitle: "Al Hamdaniyah Retail Hub",
          productId: "prod-9",
          amountInvested: 25000,
          roi: 11,
          status: "CONFIRMED",
        }}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "View Performance" }));
    expect(mockPush).toHaveBeenCalledWith(
      "/investor/assets/asset-55?productId=prod-9",
    );

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "https://api.remzik.test/investments/inv-20/db-status",
        { credentials: "include" },
      );
    });
  });

  it("renders PortfolioSummary metrics and formats negative profit in red", async () => {
    mockedGetDashboardStats.mockResolvedValueOnce({
      portfolioValue: 45000,
      totalProfit: -5000,
    });

    render(<PortfolioSummary />);

    expect(
      screen.getByText("Syncing Portfolio Metrics..."),
    ).toBeInTheDocument();

    await waitFor(() => {
      // totalInvested = 45000 - (-5000) = 50000
      expect(screen.getByText("SAR 50,000")).toBeInTheDocument();
      expect(screen.getByText("SAR 45,000")).toBeInTheDocument();
    });

    const pnlValue = screen.getByText("- SAR 5,000");
    expect(pnlValue).toBeInTheDocument();
    expect(pnlValue).toHaveStyle({ color: "rgb(220, 38, 38)" });
  });
});
