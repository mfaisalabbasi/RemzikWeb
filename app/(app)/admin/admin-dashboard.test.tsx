import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import AdminPage from "./page";
import { getAdminDashboardStats } from "@/app/integrations/api/admin";

jest.mock("@/app/integrations/api/admin", () => ({
  getAdminDashboardStats: jest.fn(),
}));

jest.mock("./components/Dashboard/StatCard", () => ({
  StatCard: ({ label, value }: { label: string; value: string }) => (
    <div data-testid={`stat-${label}`}>
      {label}: {value}
    </div>
  ),
}));

jest.mock("./components/Dashboard/UrgentQueue", () => ({
  UrgentQueue: () => <div data-testid="urgent-queue">UrgentQueue</div>,
}));

jest.mock("./components/Dashboard/RecentActivity", () => ({
  RecentActivity: () => <div data-testid="recent-activity">RecentActivity</div>,
}));

jest.mock("./components/Dashboard/LiquidityMonitor", () => ({
  LiquidityMonitor: () => (
    <div data-testid="liquidity-monitor">LiquidityMonitor</div>
  ),
}));

jest.mock("./components/Dashboard/BroadcastFeed", () => ({
  BroadcastFeed: () => <div data-testid="broadcast-feed">BroadcastFeed</div>,
}));

jest.mock("./components/Dashboard/SystemCompliance", () => ({
  SystemCompliance: () => (
    <div data-testid="system-compliance">SystemCompliance</div>
  ),
}));

jest.mock("./components/Dashboard/PipelineSnapshot", () => ({
  PipelineSnapshot: () => (
    <div data-testid="pipeline-snapshot">PipelineSnapshot</div>
  ),
}));

jest.mock("./components/Dashboard/DisputeMonitor", () => ({
  DisputeMonitor: () => <div data-testid="dispute-monitor">DisputeMonitor</div>,
}));

jest.mock("./components/Dashboard/DistributionApprovalQueue", () => ({
  DistributionApprovalQueue: () => (
    <div data-testid="distribution-queue">DistributionApprovalQueue</div>
  ),
}));

jest.mock("./components/Dashboard/RecoveryApprovalQueue", () => ({
  RecoveryApprovalQueue: () => (
    <div data-testid="recovery-queue">RecoveryApprovalQueue</div>
  ),
}));

const mockedGetAdminDashboardStats = getAdminDashboardStats as jest.Mock;

describe("Admin Dashboard Suite", () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it("shows loading placeholder initially, formats million+ AUM in SAR, and mounts all queues and monitors", async () => {
    mockedGetAdminDashboardStats.mockResolvedValueOnce({
      totalAUM: 18750000,
      investorCount: 2450,
      partnerCount: 64,
      liveAssets: 31,
    });

    render(<AdminPage />);

    expect(
      screen.getByText("Initializing Institutional Dashboard..."),
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByTestId("stat-Total AUM")).toHaveTextContent(
        "Total AUM: 18.8M SAR",
      );
      expect(screen.getByTestId("stat-Investors")).toHaveTextContent(
        "Investors: 2,450",
      );
      expect(screen.getByTestId("stat-Partners")).toHaveTextContent(
        "Partners: 64",
      );
      expect(screen.getByTestId("stat-Live Assets")).toHaveTextContent(
        "Live Assets: 31",
      );
    });

    expect(screen.getByTestId("urgent-queue")).toBeInTheDocument();
    expect(screen.getByTestId("distribution-queue")).toBeInTheDocument();
    expect(screen.getByTestId("recovery-queue")).toBeInTheDocument();
    expect(screen.getByTestId("recent-activity")).toBeInTheDocument();
    expect(screen.getByTestId("dispute-monitor")).toBeInTheDocument();
    expect(screen.getByTestId("system-compliance")).toBeInTheDocument();
    expect(screen.getByTestId("pipeline-snapshot")).toBeInTheDocument();
    expect(screen.getByTestId("liquidity-monitor")).toBeInTheDocument();
    expect(screen.getByTestId("broadcast-feed")).toBeInTheDocument();
  });

  it("formats sub-million AUM with locale SAR and handles API errors without crashing", async () => {
    const errorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    mockedGetAdminDashboardStats.mockRejectedValueOnce(
      new Error("Admin stats unavailable"),
    );

    render(<AdminPage />);

    await waitFor(() => {
      expect(errorSpy).toHaveBeenCalledWith(
        "Dashboard Load Error:",
        expect.any(Error),
      );
      expect(screen.getByTestId("stat-Total AUM")).toHaveTextContent(
        "Total AUM: 0 SAR",
      );
      expect(screen.getByTestId("stat-Live Assets")).toHaveTextContent(
        "Live Assets: 0",
      );
    });

    errorSpy.mockRestore();
  });
});
