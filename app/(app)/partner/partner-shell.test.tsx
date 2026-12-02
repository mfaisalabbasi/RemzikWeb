import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import PartnerLayout from "./layout";
import DashboardPage from "./page";
import { getCurrentUser } from "@/app/integrations/api/auth";
import {
  getMyOrganization,
  selectOrganizationContext,
  setStoredOrganizationId,
} from "@/app/integrations/api/organization";
import { useNotifications } from "@/app/integrations/hooks/useNotifications";

const mockReplace = jest.fn();
const mockPush = jest.fn();
let mockPathname = "/partner";

jest.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: mockReplace,
    push: mockPush,
  }),
  usePathname: () => mockPathname,
}));

jest.mock("@/app/integrations/api/auth", () => ({
  getCurrentUser: jest.fn(),
}));

jest.mock("@/app/integrations/api/organization", () => ({
  getMyOrganization: jest.fn(),
  selectOrganizationContext: jest.fn(),
  setStoredOrganizationId: jest.fn(),
}));

jest.mock("@/app/integrations/hooks/useNotifications", () => ({
  useNotifications: jest.fn(),
}));

jest.mock("@/app/integrations/web3/PrivyDashboardWrapper", () => ({
  PrivyDashboardWrapper: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="privy-wrapper">{children}</div>
  ),
}));

jest.mock("@/app/integrations/context/WalletContext", () => ({
  WalletProvider: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="wallet-provider">{children}</div>
  ),
}));

jest.mock("./dashboard/page", () => ({
  __esModule: true,
  default: () => <div data-testid="partner-dashboard">Partner Dashboard</div>,
}));

jest.mock("./components/layout/PartnerSidebar", () => ({
  __esModule: true,
  default: ({
    open,
    onClose,
    organizationId,
    orgRole,
    organizationName,
    organizations,
    onSelectOrganization,
    switchingOrg,
  }: {
    open: boolean;
    onClose: () => void;
    organizationId: string | null;
    orgRole: string | null;
    organizationName: string | null;
    organizations: Array<{ id: string; legalName: string }>;
    onSelectOrganization: (id: string) => void;
    switchingOrg: boolean;
  }) => (
    <aside
      data-testid="partner-sidebar"
      data-open={String(open)}
      data-switching={String(switchingOrg)}
    >
      <span>Org ID: {organizationId ?? "none"}</span>
      <span>Org Name: {organizationName ?? "none"}</span>
      <span>Org Role: {orgRole ?? "none"}</span>
      <button type="button" onClick={onClose}>
        Close Sidebar
      </button>
      {organizations.map((org) => (
        <button
          key={org.id}
          type="button"
          onClick={() => onSelectOrganization(org.id)}
        >
          Select {org.legalName}
        </button>
      ))}
    </aside>
  ),
}));

jest.mock("./components/layout/PartnerTopbar", () => ({
  __esModule: true,
  default: ({
    onMenuClick,
    notificationsCount,
    canSwitchToInvestor,
    onSwitchToInvestor,
  }: {
    onMenuClick: () => void;
    notificationsCount: number;
    canSwitchToInvestor: boolean;
    onSwitchToInvestor: () => void;
  }) => (
    <header data-testid="partner-topbar">
      <span>Partner Unread: {notificationsCount}</span>
      <span>Can Switch Investor: {String(canSwitchToInvestor)}</span>
      <button type="button" onClick={onMenuClick}>
        Open Menu
      </button>
      {canSwitchToInvestor && (
        <button type="button" onClick={onSwitchToInvestor}>
          Switch to Investor
        </button>
      )}
    </header>
  ),
}));

const mockedGetCurrentUser = getCurrentUser as jest.Mock;
const mockedGetMyOrganization = getMyOrganization as jest.Mock;
const mockedSelectOrganizationContext = selectOrganizationContext as jest.Mock;
const mockedSetStoredOrganizationId = setStoredOrganizationId as jest.Mock;
const mockedUseNotifications = useNotifications as jest.Mock;

describe("Partner Shell (Layout & Dashboard Entry)", () => {
  let activeOrgId = "org-1";

  beforeEach(() => {
    jest.clearAllMocks();
    window.localStorage.clear();
    mockPathname = "/partner";
    activeOrgId = "org-1";
    mockedUseNotifications.mockReturnValue({ unreadCount: 5 });

    mockedGetMyOrganization.mockImplementation(async () => {
      if (activeOrgId === "org-2") {
        return {
          currentRole: "ORG_ADMIN",
          organization: { id: "org-2", legalName: "Red Sea RWA Holdings" },
          organizations: [
            { id: "org-1", legalName: "Al Hamdaniyah Capital" },
            { id: "org-2", legalName: "Red Sea RWA Holdings" },
          ],
        };
      }
      return {
        currentRole: "ORIGINATOR",
        organization: { id: "org-1", legalName: "Al Hamdaniyah Capital" },
        organizations: [
          { id: "org-1", legalName: "Al Hamdaniyah Capital" },
          { id: "org-2", legalName: "Red Sea RWA Holdings" },
        ],
      };
    });

    mockedSelectOrganizationContext.mockImplementation(
      async (orgId: string) => {
        activeOrgId = orgId;
        return { ok: true };
      },
    );
  });

  it("authorizes partner workspace, toggles sidebar, switches orgs, and switches to investor portal", async () => {
    mockedGetCurrentUser.mockResolvedValue({
      id: "usr-p1",
      role: "INVESTOR",
    });

    render(
      <PartnerLayout>
        <DashboardPage />
      </PartnerLayout>,
    );

    expect(screen.getByText("Loading...")).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByTestId("partner-dashboard")).toBeInTheDocument();
      expect(screen.getByText("Org ID: org-1")).toBeInTheDocument();
    });

    expect(mockedUseNotifications).toHaveBeenCalledWith("usr-p1", "PARTNERS");
    expect(screen.getByText("Partner Unread: 5")).toBeInTheDocument();
    expect(
      screen.getByText("Org Name: Al Hamdaniyah Capital"),
    ).toBeInTheDocument();
    expect(screen.getByText("Org Role: ORIGINATOR")).toBeInTheDocument();

    // Sidebar toggle
    const sidebar = screen.getByTestId("partner-sidebar");
    expect(sidebar).toHaveAttribute("data-open", "false");
    fireEvent.click(screen.getByRole("button", { name: "Open Menu" }));
    expect(sidebar).toHaveAttribute("data-open", "true");
    fireEvent.click(screen.getByRole("button", { name: "Close Sidebar" }));
    expect(sidebar).toHaveAttribute("data-open", "false");

    // Organization context switch
    fireEvent.click(
      screen.getByRole("button", { name: "Select Red Sea RWA Holdings" }),
    );

    await waitFor(() => {
      expect(mockedSetStoredOrganizationId).toHaveBeenCalledWith("org-2");
      expect(mockedSelectOrganizationContext).toHaveBeenCalledWith("org-2");
      expect(screen.getByText("Org ID: org-2")).toBeInTheDocument();
      expect(
        screen.getByText("Org Name: Red Sea RWA Holdings"),
      ).toBeInTheDocument();
      expect(screen.getByText("Org Role: ORG_ADMIN")).toBeInTheDocument();
    });

    // Switch to Investor portal
    fireEvent.click(screen.getByRole("button", { name: "Switch to Investor" }));
    expect(window.localStorage.getItem("remzik_preferred_portal")).toBe(
      "INVESTOR",
    );
    expect(mockPush).toHaveBeenCalledWith("/investor");
  });

  it("redirects unauthorized users to /auth/login and guards restricted org routes", async () => {
    mockedGetCurrentUser.mockResolvedValue({
      id: "usr-unauth",
      role: "INVESTOR",
    });
    mockedGetMyOrganization.mockResolvedValue({ organization: null });

    const { rerender } = render(
      <PartnerLayout>
        <div>Restricted View</div>
      </PartnerLayout>,
    );

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith("/auth/login");
    });

    mockReplace.mockClear();
    mockPathname = "/partner/wallet";
    mockedGetCurrentUser.mockResolvedValue({
      id: "usr-viewer",
      role: "PARTNER",
    });
    mockedGetMyOrganization.mockResolvedValue({
      currentRole: "VIEWER",
      organization: { id: "org-1", legalName: "Jeddah Vault SPV" },
      organizations: [],
    });

    rerender(
      <PartnerLayout>
        <div>Wallet Guard View</div>
      </PartnerLayout>,
    );

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith("/partner/organization");
    });
  });
});
