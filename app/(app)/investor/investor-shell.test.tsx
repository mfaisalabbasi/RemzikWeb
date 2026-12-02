import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import DashboardPage from "./page";
import InvestorLayout from "./layout";
import { getCurrentUser } from "@/app/integrations/api/auth";
import { getMyOrganization } from "@/app/integrations/api/organization";
import { useNotifications } from "@/app/integrations/hooks/useNotifications";

const mockReplace = jest.fn();
const mockPush = jest.fn();

jest.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: mockReplace,
    push: mockPush,
  }),
}));

jest.mock("@/app/integrations/api/auth", () => ({
  getCurrentUser: jest.fn(),
}));

jest.mock("@/app/integrations/api/organization", () => ({
  getMyOrganization: jest.fn(),
}));

jest.mock("@/app/integrations/hooks/useNotifications", () => ({
  useNotifications: jest.fn(),
}));

jest.mock("@/app/integrations/web3/PrivyDashboardWrapper", () => ({
  PrivyDashboardWrapper: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="privy-wrapper">{children}</div>
  ),
}));

jest.mock("../../integrations/context/WalletContext", () => ({
  WalletProvider: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="wallet-provider">{children}</div>
  ),
}));

jest.mock("./components/layout/SideBar", () => ({
  __esModule: true,
  default: ({ open, onClose }: { open: boolean; onClose: () => void }) => (
    <div data-testid="investor-sidebar" data-open={String(open)}>
      <button type="button" onClick={onClose}>
        Close Sidebar
      </button>
    </div>
  ),
}));

jest.mock("./components/layout/TopBar", () => ({
  __esModule: true,
  default: ({
    onMenuClick,
    notificationsCount,
    canSwitchToPartner,
    onSwitchToPartner,
  }: {
    onMenuClick: () => void;
    notificationsCount: number;
    canSwitchToPartner: boolean;
    onSwitchToPartner: () => void;
  }) => (
    <div data-testid="investor-topbar">
      <span>Unread: {notificationsCount}</span>
      <button type="button" onClick={onMenuClick}>
        Open Menu
      </button>
      {canSwitchToPartner && (
        <button type="button" onClick={onSwitchToPartner}>
          Switch to Partner
        </button>
      )}
    </div>
  ),
}));

jest.mock("@/app/(app)/investor/components/Dashboard/KycAlert", () => ({
  __esModule: true,
  default: ({ user }: { user: { fullName?: string } | null }) => (
    <div data-testid="kyc-alert">KYC User: {user?.fullName ?? "none"}</div>
  ),
}));

jest.mock("@/app/(app)/investor/components/Dashboard/KPICards", () => ({
  __esModule: true,
  default: () => <div data-testid="kpi-cards">KPI Cards</div>,
}));

jest.mock(
  "@/app/(app)/investor/components/Dashboard/PortfolioSnapshot",
  () => ({
    __esModule: true,
    default: () => (
      <div data-testid="portfolio-snapshot">Portfolio Snapshot</div>
    ),
  }),
);

jest.mock("@/app/(app)/investor/components/Dashboard/RecentActivity", () => ({
  __esModule: true,
  default: () => <div data-testid="recent-activity">Recent Activity</div>,
}));

const mockedGetCurrentUser = getCurrentUser as jest.Mock;
const mockedGetMyOrganization = getMyOrganization as jest.Mock;
const mockedUseNotifications = useNotifications as jest.Mock;

describe("Investor Portal — InvestorLayout & DashboardPage", () => {
  beforeEach(() => {
    window.localStorage.clear();
    jest.clearAllMocks();
    mockedUseNotifications.mockReturnValue({ unreadCount: 3 });
  });

  describe("InvestorLayout authorization & portal switching", () => {
    it("redirects to /auth/login when getCurrentUser throws", async () => {
      mockedGetCurrentUser.mockRejectedValueOnce(new Error("Unauthorized"));
      mockedGetMyOrganization.mockResolvedValueOnce(null);

      render(
        <InvestorLayout>
          <div>Child Content</div>
        </InvestorLayout>,
      );

      expect(
        screen.getByText("Loading Investor Portal..."),
      ).toBeInTheDocument();

      await waitFor(() => {
        expect(mockReplace).toHaveBeenCalledWith("/auth/login");
      });
    });

    it("redirects to /auth/login when user lacks investor/partner role and has no org", async () => {
      mockedGetCurrentUser.mockResolvedValueOnce({
        id: "u-guest",
        role: "GUEST",
      });
      mockedGetMyOrganization.mockResolvedValueOnce(null);

      render(
        <InvestorLayout>
          <div>Child Content</div>
        </InvestorLayout>,
      );

      await waitFor(() => {
        expect(mockReplace).toHaveBeenCalledWith("/auth/login");
      });
    });

    it("redirects to /partner when preferred portal is PARTNER and user has active org", async () => {
      window.localStorage.setItem("remzik_preferred_portal", "PARTNER");
      mockedGetCurrentUser.mockResolvedValueOnce({
        id: "u-1",
        role: "INVESTOR",
      });
      mockedGetMyOrganization.mockResolvedValueOnce({
        organization: { id: "org-1", legalName: "Al Hamdaniyah RWA" },
      });

      render(
        <InvestorLayout>
          <div>Child Content</div>
        </InvestorLayout>,
      );

      await waitFor(() => {
        expect(mockReplace).toHaveBeenCalledWith("/partner");
      });
    });

    it("renders layout with unread count, sidebar toggle, and partner switch for org members", async () => {
      mockedGetCurrentUser.mockResolvedValueOnce({
        id: "u-2",
        role: "INVESTOR",
      });
      mockedGetMyOrganization.mockResolvedValueOnce({
        organization: { id: "org-2", legalName: "Jeddah Partner Org" },
      });

      render(
        <InvestorLayout>
          <div>Protected Investor View</div>
        </InvestorLayout>,
      );

      await waitFor(() => {
        expect(screen.getByText("Protected Investor View")).toBeInTheDocument();
      });

      expect(screen.getByText("Unread: 3")).toBeInTheDocument();
      expect(screen.getByTestId("investor-sidebar")).toHaveAttribute(
        "data-open",
        "false",
      );

      fireEvent.click(screen.getByText("Open Menu"));
      expect(screen.getByTestId("investor-sidebar")).toHaveAttribute(
        "data-open",
        "true",
      );

      fireEvent.click(screen.getByText("Close Sidebar"));
      expect(screen.getByTestId("investor-sidebar")).toHaveAttribute(
        "data-open",
        "false",
      );

      fireEvent.click(screen.getByText("Switch to Partner"));
      expect(window.localStorage.getItem("remzik_preferred_portal")).toBe(
        "PARTNER",
      );
      expect(mockPush).toHaveBeenCalledWith("/partner");
    });
  });

  describe("DashboardPage rendering & user hydration", () => {
    it("renders personalized welcome banner and all dashboard widgets", async () => {
      mockedGetCurrentUser.mockResolvedValueOnce({
        id: "u-10",
        fullName: "Muhammad Faisal",
      });

      render(<DashboardPage />);

      expect(
        screen.getByText("Initializing Secure Ledger Feed..."),
      ).toBeInTheDocument();

      await waitFor(() => {
        expect(
          screen.getByRole("heading", { name: /Welcome back,\s*Muhammad/i }),
        ).toBeInTheDocument();
      });

      expect(screen.getByTestId("kyc-alert")).toHaveTextContent(
        "KYC User: Muhammad Faisal",
      );
      expect(screen.getByTestId("kpi-cards")).toBeInTheDocument();
      expect(screen.getByTestId("portfolio-snapshot")).toBeInTheDocument();
      expect(screen.getByTestId("recent-activity")).toBeInTheDocument();
    });

    it("falls back to Investor when user fetch fails or fullName is missing", async () => {
      const consoleErrorSpy = jest
        .spyOn(console, "error")
        .mockImplementation(() => {});
      mockedGetCurrentUser.mockRejectedValueOnce(new Error("Network error"));

      render(<DashboardPage />);

      await waitFor(() => {
        expect(
          screen.getByRole("heading", { name: /Welcome back,\s*Investor/i }),
        ).toBeInTheDocument();
      });

      expect(screen.getByTestId("kyc-alert")).toHaveTextContent(
        "KYC User: none",
      );
      consoleErrorSpy.mockRestore();
    });
  });
});
