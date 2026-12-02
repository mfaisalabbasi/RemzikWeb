import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import PartnerDashboardPage from "./dashboard/page";
import {
  getFundingTable,
  getLiveFundingAssets,
  getPartnerInvestmentProducts,
  getPartnerKPI,
} from "@/app/integrations/api/asset";
import {
  getBusinessProfileStatus,
  uploadBusinessDocs,
} from "@/app/integrations/api/partner";
import { getCurrentUser } from "@/app/integrations/api/auth";
import { getMyOrganization } from "@/app/integrations/api/organization";
import api from "@/app/integrations/lib/axios";

jest.mock("@/app/integrations/api/asset", () => ({
  getFundingTable: jest.fn(),
  getLiveFundingAssets: jest.fn(),
  getPartnerInvestmentProducts: jest.fn(),
  getPartnerKPI: jest.fn(),
}));

jest.mock("@/app/integrations/api/partner", () => ({
  getBusinessProfileStatus: jest.fn(),
  uploadBusinessDocs: jest.fn(),
}));

jest.mock("@/app/integrations/api/auth", () => ({
  getCurrentUser: jest.fn(),
}));

jest.mock("@/app/integrations/api/organization", () => ({
  getMyOrganization: jest.fn(),
}));

jest.mock("@/app/integrations/lib/axios", () => ({
  __esModule: true,
  default: {
    post: jest.fn(),
  },
}));

jest.mock("./components/Dashboard/PerformanceCards", () => ({
  __esModule: true,
  default: ({ currency }: { currency: string }) => (
    <div data-testid="performance-cards">Perf ({currency})</div>
  ),
}));

jest.mock("./components/Dashboard/NeedsAttentionCard", () => ({
  __esModule: true,
  default: ({
    businessStatus,
    pendingComplianceCount,
  }: {
    businessStatus: string | null;
    pendingComplianceCount: number;
  }) => (
    <div data-testid="needs-attention">
      Status: {String(businessStatus)} | Pending: {pendingComplianceCount}
    </div>
  ),
}));

jest.mock("./components/Dashboard/RecentActivityFeed", () => ({
  __esModule: true,
  default: ({ currency }: { currency: string }) => (
    <div data-testid="recent-activity">Activity ({currency})</div>
  ),
}));

const mockedGetPartnerKPI = getPartnerKPI as jest.Mock;
const mockedGetLiveFundingAssets = getLiveFundingAssets as jest.Mock;
const mockedGetPartnerInvestmentProducts =
  getPartnerInvestmentProducts as jest.Mock;
const mockedGetFundingTable = getFundingTable as jest.Mock;
const mockedGetBusinessProfileStatus = getBusinessProfileStatus as jest.Mock;
const mockedUploadBusinessDocs = uploadBusinessDocs as jest.Mock;
const mockedGetCurrentUser = getCurrentUser as jest.Mock;
const mockedGetMyOrganization = getMyOrganization as jest.Mock;
const mockedApiPost = api.post as jest.Mock;

describe("Partner Dashboard & Widgets Suite", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    window.alert = jest.fn();

    mockedGetBusinessProfileStatus.mockResolvedValue({
      status: "UNVERIFIED",
      currency: "SAR",
      jurisdiction: "SA",
    });

    mockedGetPartnerKPI.mockResolvedValue({
      totalAssets: 4,
      activeFunding: 2,
      fullyFunded: 1,
      pendingCompliance: 1,
      totalRaised: 3750000,
      avgROI: 11.2,
    });

    mockedGetLiveFundingAssets.mockResolvedValue([
      {
        id: "live-1",
        name: "Jeddah Logistics Hub",
        productId: "prod-senior-1",
        target: 2000000,
        raised: 1500000,
        pendingAmount: 250000,
        stage: "ACTIVE",
      },
    ]);

    mockedGetPartnerInvestmentProducts.mockResolvedValue([
      { id: "prod-senior-1", productName: "Senior Murabaha Tranche" },
    ]);

    mockedGetFundingTable.mockResolvedValue([
      {
        id: "row-1",
        name: "Jeddah Logistics Hub",
        productId: "prod-senior-1",
        target: 2000000,
        raised: 1500000,
        investors: 12,
        status: "FUNDING",
      },
    ]);

    mockedGetMyOrganization.mockResolvedValue({
      currentRole: "ORG_ADMIN",
      organization: {
        id: "org-1",
        legalName: "Al Hamdaniyah Capital",
        verificationStatus: "UNVERIFIED",
        defaultCurrency: "SAR",
        jurisdiction: "SA",
      },
    });

    mockedGetCurrentUser.mockResolvedValue({
      id: "usr-1",
      fullName: "Faisal Abbasi",
      dob: "1999-05-10",
      kyc: {
        status: "REJECTED",
        rejectionReason: "ID document expired",
      },
    });
  });

  it("renders workspace context, KPI cards, live funding cards, funding table, and uploads business docs", async () => {
    mockedUploadBusinessDocs.mockResolvedValueOnce({ uploaded: true });

    render(<PartnerDashboardPage />);

    await waitFor(() => {
      expect(
        screen.getAllByText("Senior Murabaha Tranche").length,
      ).toBeGreaterThan(0);
      expect(
        screen.getByRole("heading", {
          name: "Institutional Business Verification",
        }),
      ).toBeInTheDocument();
    });

    expect(screen.getByText("Total Assets")).toBeInTheDocument();
    expect(screen.getByText("4")).toBeInTheDocument();
    expect(screen.getByText("Active Funding")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.getByText("Avg ROI")).toBeInTheDocument();
    expect(screen.getByText("11.2%")).toBeInTheDocument();

    expect(screen.getByText("75% Confirmed")).toBeInTheDocument();
    expect(screen.getByText(/Pending Settlement:/i)).toBeInTheDocument();

    const fileInputs = Array.from(
      document.querySelectorAll('input[type="file"]'),
    ) as HTMLInputElement[];
    const crFile = new File(["cr"], "cr-cert.pdf", { type: "application/pdf" });
    fireEvent.change(fileInputs[0], { target: { files: [crFile] } });

    fireEvent.click(
      screen.getByRole("button", { name: "Submit for Verification" }),
    );

    await waitFor(() => {
      expect(mockedUploadBusinessDocs).toHaveBeenCalledTimes(1);
      const fd = mockedUploadBusinessDocs.mock.calls[0][0] as FormData;
      expect(fd.get("crDocument")).toBe(crFile);
      expect(window.alert).toHaveBeenCalledWith(
        "Institutional verification documents submitted. Review status is now pending.",
      );
    });
  });

  it("opens KycAlert modal on REJECTED KYC and submits resubmission payload", async () => {
    mockedApiPost.mockResolvedValueOnce({ data: { ok: true } });

    render(<PartnerDashboardPage />);

    await waitFor(() => {
      expect(
        screen.getByText("Identity Verification Failed"),
      ).toBeInTheDocument();
      expect(screen.getByText("ID document expired")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Re-verify Account/i }));

    expect(
      screen.getByRole("heading", { name: "Secure Vault" }),
    ).toBeInTheDocument();

    const modalOverlay = document.querySelector(".modalOverlay") as HTMLElement;
    const modalFileInputs = Array.from(
      modalOverlay.querySelectorAll('input[type="file"]'),
    ) as HTMLInputElement[];
    const idFile = new File(["id"], "national-id.png", { type: "image/png" });
    const addrFile = new File(["bill"], "utility.pdf", {
      type: "application/pdf",
    });

    fireEvent.change(modalFileInputs[0], { target: { files: [idFile] } });
    fireEvent.change(modalFileInputs[1], { target: { files: [addrFile] } });

    const submitBtn = screen.getByRole("button", {
      name: "Finalize & Re-submit",
    });
    expect(submitBtn).not.toBeDisabled();
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(mockedApiPost).toHaveBeenCalledWith(
        "/kyc/submit",
        expect.any(FormData),
        expect.objectContaining({
          headers: { "Content-Type": "multipart/form-data" },
        }),
      );
      const sentFormData = mockedApiPost.mock.calls[0][1] as FormData;
      expect(sentFormData.get("fullName")).toBe("Faisal Abbasi");
      expect(sentFormData.get("dob")).toBe("1999-05-10");
      expect(sentFormData.get("idDocument")).toBe(idFile);
      expect(sentFormData.get("addressProof")).toBe(addrFile);
    });
  });
});
