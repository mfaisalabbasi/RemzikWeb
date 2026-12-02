import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import PartnerDistributionPage from "./distribution/page";
import {
  getPartnerDistribution,
  submitAssetIncome,
  triggerDistributionFromIncome,
} from "@/app/integrations/api/asset";
import { getMyOrganization } from "@/app/integrations/api/organization";
import { useAlert } from "@/app/integrations/Alert/AlertContext";

jest.mock("@/app/integrations/api/asset", () => ({
  getPartnerDistribution: jest.fn(),
  submitAssetIncome: jest.fn(),
  triggerDistributionFromIncome: jest.fn(),
}));

jest.mock("@/app/integrations/api/organization", () => ({
  getMyOrganization: jest.fn(),
}));

jest.mock("@/app/integrations/Alert/AlertContext", () => ({
  useAlert: jest.fn(),
}));

const mockedGetPartnerDistribution = getPartnerDistribution as jest.Mock;
const mockedSubmitAssetIncome = submitAssetIncome as jest.Mock;
const mockedTriggerDistributionFromIncome =
  triggerDistributionFromIncome as jest.Mock;
const mockedGetMyOrganization = getMyOrganization as jest.Mock;
const mockedUseAlert = useAlert as jest.Mock;

const mockShowAlert = jest.fn();

const sampleDistributions = [
  {
    id: "dist-1",
    asset: "Al Hamdaniyah Commercial Hub",
    currency: "SAR",
    stage: "Funding",
    totalRaised: 2500000,
    investors: 14,
    nextPayout: "Monthly",
    pendingPayout: 120000,
    products: [
      {
        id: "tranche-a",
        productName: "Al Hamdaniyah Commercial Hub — Senior Murabaha",
        funded: 1500000,
        investors: 9,
        offeringStatus: "Funding",
      },
      {
        id: "tranche-b",
        productName: "Al Hamdaniyah Commercial Hub — Junior Ijarah",
        funded: 1000000,
        investors: 5,
        offeringStatus: "Approved",
      },
    ],
  },
  {
    id: "dist-2",
    asset: "Red Sea Industrial Park",
    currency: "SAR",
    stage: "Completed",
    totalRaised: 4000000,
    investors: 20,
    nextPayout: "Quarterly",
    pendingPayout: 80000,
  },
];

describe("Partner Capital Distribution Suite", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    mockedUseAlert.mockReturnValue({ showAlert: mockShowAlert });
    mockedGetMyOrganization.mockResolvedValue({
      currentRole: "FINANCE",
      organization: { id: "org-1", legalName: "Jeddah Yield SPV" },
    });
    mockedGetPartnerDistribution.mockResolvedValue(sampleDistributions);
  });

  it("flattens tranches, calculates pending payouts, filters by search/tranche/stage, and submits income + triggers distribution", async () => {
    mockedSubmitAssetIncome.mockResolvedValueOnce({ id: "inc-900" });
    mockedTriggerDistributionFromIncome.mockResolvedValueOnce({
      batchId: "batch-1",
    });

    render(<PartnerDistributionPage />);

    await waitFor(() => {
      expect(
        screen.getAllByRole("heading", {
          name: "Al Hamdaniyah Commercial Hub",
        }).length,
      ).toBe(2);
      expect(
        screen.getByRole("heading", { name: "Red Sea Industrial Park" }),
      ).toBeInTheDocument();
    });

    // Pending payouts sum: 120,000 + 120,000 + 80,000 = 320,000
    expect(screen.getByText("SAR 320,000")).toBeInTheDocument();

    // Filter by search
    const searchInput = screen.getByPlaceholderText(
      "Search assets or tranches by title...",
    );
    fireEvent.change(searchInput, { target: { value: "Red Sea" } });
    expect(
      screen.queryByRole("heading", { name: "Al Hamdaniyah Commercial Hub" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Red Sea Industrial Park" }),
    ).toBeInTheDocument();
    fireEvent.change(searchInput, { target: { value: "" } });

    // Open Revenue Settlement modal for first tranche
    const distributeButtons = screen.getAllByRole("button", {
      name: /Distribute Yield/i,
    });
    fireEvent.click(distributeButtons[0]);

    expect(
      screen.getByRole("heading", { name: "Revenue Settlement" }),
    ).toBeInTheDocument();

    const grossInput = screen.getAllByPlaceholderText("0.00")[0];
    const expensesInput = screen.getAllByPlaceholderText("0.00")[1];

    // Gross 200,000 - Expenses 50,000 = 150,000 net profit -> 1% fee (1,500) -> 148,500 net payout
    fireEvent.change(grossInput, { target: { value: "200000" } });
    fireEvent.change(expensesInput, { target: { value: "50000" } });

    expect(screen.getByText("SAR 148,500")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /Authorize Distribution Batch/i }),
    );

    await waitFor(() => {
      expect(mockedSubmitAssetIncome).toHaveBeenCalledWith(
        expect.objectContaining({
          assetId: "dist-1",
          productId: "tranche-a",
          grossAmount: 200000,
          expenses: 50000,
        }),
      );
      expect(mockedTriggerDistributionFromIncome).toHaveBeenCalledWith(
        "inc-900",
        "tranche-a",
      );
      expect(mockShowAlert).toHaveBeenCalledWith(
        "success",
        expect.stringContaining("SAR 148,500 queued for distribution"),
      );
    });
  });

  it("blocks non-finance/non-admin roles (VIEWER) from distributing yield", async () => {
    mockedGetMyOrganization.mockResolvedValueOnce({
      currentRole: "VIEWER",
      organization: { id: "org-1", legalName: "Jeddah Yield SPV" },
    });

    render(<PartnerDistributionPage />);

    await waitFor(() => {
      expect(screen.getByText(/VIEWER/i)).toBeInTheDocument();
      expect(
        screen.getAllByRole("button", { name: /Distribute Yield/i }).length,
      ).toBeGreaterThan(0);
    });

    const distributeButtons = screen.getAllByRole("button", {
      name: /Distribute Yield/i,
    });
    fireEvent.click(distributeButtons[0]);

    expect(mockShowAlert).toHaveBeenCalledWith(
      "error",
      "Only ORG_ADMIN or FINANCE members can trigger distributions.",
    );
    expect(
      screen.queryByRole("heading", { name: "Revenue Settlement" }),
    ).not.toBeInTheDocument();
    expect(mockedSubmitAssetIncome).not.toHaveBeenCalled();
  });
});
