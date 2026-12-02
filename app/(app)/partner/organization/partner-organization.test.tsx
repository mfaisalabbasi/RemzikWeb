import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import PartnerOrganizationPage from "./page";
import {
  createOrganization,
  getMyOrganization,
  getOrganizationAuditLogs,
  getStoredOrganizationId,
  inviteOrganizationMember,
  leaveOrganization,
  listOrganizationMembers,
  resendOrganizationInvitation,
  revokeOrganizationInvitation,
  selectOrganizationContext,
  setStoredOrganizationId,
  updateOrganization,
  updateOrganizationMemberRole,
  updateOrganizationMemberStatus,
} from "@/app/integrations/api/organization";
import { useAlert } from "@/app/integrations/Alert/AlertContext";

jest.mock("@/app/integrations/api/organization", () => ({
  createOrganization: jest.fn(),
  getMyOrganization: jest.fn(),
  getStoredOrganizationId: jest.fn(),
  getOrganizationAuditLogs: jest.fn(),
  inviteOrganizationMember: jest.fn(),
  leaveOrganization: jest.fn(),
  listOrganizationMembers: jest.fn(),
  resendOrganizationInvitation: jest.fn(),
  revokeOrganizationInvitation: jest.fn(),
  selectOrganizationContext: jest.fn(),
  setStoredOrganizationId: jest.fn(),
  updateOrganization: jest.fn(),
  updateOrganizationMemberRole: jest.fn(),
  updateOrganizationMemberStatus: jest.fn(),
}));

jest.mock("@/app/integrations/Alert/AlertContext", () => ({
  useAlert: jest.fn(),
}));

const mockedGetMyOrganization = getMyOrganization as jest.Mock;
const mockedCreateOrganization = createOrganization as jest.Mock;
const mockedUpdateOrganization = updateOrganization as jest.Mock;
const mockedListOrganizationMembers = listOrganizationMembers as jest.Mock;
const mockedGetOrganizationAuditLogs = getOrganizationAuditLogs as jest.Mock;
const mockedInviteOrganizationMember = inviteOrganizationMember as jest.Mock;
const mockedSelectOrganizationContext = selectOrganizationContext as jest.Mock;
const mockedGetStoredOrganizationId = getStoredOrganizationId as jest.Mock;
const mockedSetStoredOrganizationId = setStoredOrganizationId as jest.Mock;
const mockedLeaveOrganization = leaveOrganization as jest.Mock;
const mockedResendOrganizationInvitation =
  resendOrganizationInvitation as jest.Mock;
const mockedRevokeOrganizationInvitation =
  revokeOrganizationInvitation as jest.Mock;
const mockedUpdateOrganizationMemberRole =
  updateOrganizationMemberRole as jest.Mock;
const mockedUpdateOrganizationMemberStatus =
  updateOrganizationMemberStatus as jest.Mock;
const mockedUseAlert = useAlert as jest.Mock;

const mockShowAlert = jest.fn();

describe("Partner Organization & Access Governance Suite", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    mockedUseAlert.mockReturnValue({ showAlert: mockShowAlert });
    mockedGetStoredOrganizationId.mockReturnValue("org-1");
    mockedGetOrganizationAuditLogs.mockResolvedValue([]);
    mockedListOrganizationMembers.mockResolvedValue([
      {
        id: "mem-1",
        email: "originator@jeddahspv.sa",
        role: "ORIGINATOR",
        status: "ACTIVE",
      },
    ]);
  });

  it("allows creating a new organization when none exists", async () => {
    mockedGetMyOrganization
      .mockResolvedValueOnce({
        organization: null,
        currentRole: null,
        organizations: [],
      })
      .mockResolvedValueOnce({
        currentRole: "ORG_ADMIN",
        organization: {
          id: "org-new-1",
          legalName: "Al Hamdaniyah Developments LLC",
          tradingName: "Hamdaniyah RWA",
          jurisdiction: "SA",
          defaultCurrency: "SAR",
          verificationStatus: "UNVERIFIED",
        },
        organizations: [
          {
            organizationId: "org-new-1",
            organizationName: "Al Hamdaniyah Developments LLC",
            role: "ORG_ADMIN",
          },
        ],
      });

    mockedCreateOrganization.mockResolvedValueOnce({ id: "org-new-1" });

    render(<PartnerOrganizationPage />);

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "Register Organization" }),
      ).toBeInTheDocument();
    });

    fireEvent.change(screen.getByPlaceholderText("e.g., ABC Properties LLC"), {
      target: { value: "Al Hamdaniyah Developments LLC" },
    });
    fireEvent.change(screen.getByPlaceholderText("Optional trading name"), {
      target: { value: "Hamdaniyah RWA" },
    });

    fireEvent.click(
      screen.getByRole("button", { name: "Create Organization" }),
    );

    await waitFor(() => {
      expect(mockedCreateOrganization).toHaveBeenCalledWith(
        expect.objectContaining({
          legalName: "Al Hamdaniyah Developments LLC",
          tradingName: "Hamdaniyah RWA",
          jurisdiction: "SA",
          defaultCurrency: "SAR",
        }),
      );
      expect(mockShowAlert).toHaveBeenCalledWith(
        "success",
        "Institutional organization created.",
      );
    });
  });

  it("updates organization profile, switches active organization context, and sends employee invitation as ORG_ADMIN", async () => {
    mockedGetMyOrganization
      .mockResolvedValueOnce({
        currentRole: "ORG_ADMIN",
        organization: {
          id: "org-1",
          legalName: "Jeddah Commercial SPV",
          tradingName: "Jeddah SPV",
          jurisdiction: "SA",
          defaultCurrency: "SAR",
          verificationStatus: "VERIFIED",
        },
        organizations: [
          {
            organizationId: "org-1",
            organizationName: "Jeddah Commercial SPV",
            role: "ORG_ADMIN",
          },
          {
            organizationId: "org-2",
            organizationName: "Red Sea RWA Holdings",
            role: "FINANCE",
          },
        ],
      })
      .mockResolvedValue({
        currentRole: "ORG_ADMIN",
        organization: {
          id: "org-1",
          legalName: "Jeddah Commercial SPV Updated",
          tradingName: "Jeddah SPV",
          jurisdiction: "SA",
          defaultCurrency: "SAR",
          verificationStatus: "VERIFIED",
        },
        organizations: [
          {
            organizationId: "org-1",
            organizationName: "Jeddah Commercial SPV Updated",
            role: "ORG_ADMIN",
          },
          {
            organizationId: "org-2",
            organizationName: "Red Sea RWA Holdings",
            role: "FINANCE",
          },
        ],
      });

    mockedUpdateOrganization.mockResolvedValueOnce({ ok: true });
    mockedSelectOrganizationContext.mockResolvedValueOnce({ ok: true });
    mockedInviteOrganizationMember.mockResolvedValueOnce({ ok: true });

    render(<PartnerOrganizationPage />);

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "Institutional Entity Profile" }),
      ).toBeInTheDocument();
    });

    // Update legal entity name
    const legalInput = screen.getByDisplayValue("Jeddah Commercial SPV");
    fireEvent.change(legalInput, {
      target: { value: "Jeddah Commercial SPV Updated" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Save Organization Details" }),
    );

    await waitFor(() => {
      expect(mockedUpdateOrganization).toHaveBeenCalledWith(
        expect.objectContaining({
          legalName: "Jeddah Commercial SPV Updated",
        }),
      );
      expect(mockShowAlert).toHaveBeenCalledWith(
        "success",
        "Organization details updated.",
      );
    });

    // Switch organization context via select
    const orgSwitchSelect = screen.getByDisplayValue(
      "Jeddah Commercial SPV Updated (ORG_ADMIN)",
    );
    fireEvent.change(orgSwitchSelect, { target: { value: "org-2" } });

    await waitFor(() => {
      expect(mockedSetStoredOrganizationId).toHaveBeenCalledWith("org-2");
      expect(mockedSelectOrganizationContext).toHaveBeenCalledWith("org-2");
      expect(mockShowAlert).toHaveBeenCalledWith(
        "success",
        "Switched active organization context.",
      );
    });

    // Invite employee
    const emailInput = screen.getByPlaceholderText("colleague@institution.com");
    fireEvent.change(emailInput, {
      target: { value: "finance@jeddahspv.sa" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Invite Employee/i }));

    await waitFor(() => {
      expect(mockedInviteOrganizationMember).toHaveBeenCalledWith({
        email: "finance@jeddahspv.sa",
        role: "ORIGINATOR",
      });
      expect(mockShowAlert).toHaveBeenCalledWith(
        "success",
        "Invitation sent to finance@jeddahspv.sa.",
      );
    });
  });

  it("shows read-only profile indicator for non-admin roles (VIEWER)", async () => {
    mockedGetMyOrganization.mockResolvedValueOnce({
      currentRole: "VIEWER",
      organization: {
        id: "org-1",
        legalName: "Jeddah Commercial SPV",
        verificationStatus: "VERIFIED",
      },
      organizations: [],
    });

    render(<PartnerOrganizationPage />);

    await waitFor(() => {
      expect(
        screen.getByText(/Read-only profile \(ORG_ADMIN required to edit\)/i),
      ).toBeInTheDocument();
    });

    expect(
      screen.queryByRole("button", { name: /Invite Employee/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Save Organization Details" }),
    ).not.toBeInTheDocument();
  });
});
