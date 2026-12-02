import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import PartnerAssetsPage from "./assets/page";
import {
  createInvestmentProduct,
  getPartnerAssets,
  getPartnerInvestmentProducts,
  submitAsset,
} from "@/app/integrations/api/asset";
import { getCurrentUser } from "@/app/integrations/api/auth";
import { getMyOrganization } from "@/app/integrations/api/organization";

jest.mock("next/link", () => ({
  __esModule: true,
  default: ({
    href,
    children,
  }: {
    href: string;
    children: React.ReactNode;
  }) => <a href={href}>{children}</a>,
}));

jest.mock("@/app/integrations/api/asset", () => ({
  createInvestmentProduct: jest.fn(),
  getPartnerAssets: jest.fn(),
  getPartnerInvestmentProducts: jest.fn(),
  submitAsset: jest.fn(),
}));

jest.mock("@/app/integrations/api/auth", () => ({
  getCurrentUser: jest.fn(),
}));

jest.mock("@/app/integrations/api/organization", () => ({
  getMyOrganization: jest.fn(),
}));

// Keep form submission deterministic in JSDOM by validating core fields in resolver
jest.mock("@hookform/resolvers/zod", () => ({
  zodResolver: () => async (values: Record<string, any>) => {
    const errors: Record<string, { message: string }> = {};
    if (!values.title || !String(values.title).trim()) {
      errors.title = { message: "Title is required" };
    }
    if (!values.type) {
      errors.type = { message: "Type is required" };
    }
    if (!values.description || !String(values.description).trim()) {
      errors.description = { message: "Description is required" };
    }
    if (!values.totalValue || Number(values.totalValue) <= 0) {
      errors.totalValue = { message: "Total value must be positive" };
    }
    return {
      values,
      errors,
    };
  },
}));

const mockedGetPartnerAssets = getPartnerAssets as jest.Mock;
const mockedGetPartnerInvestmentProducts =
  getPartnerInvestmentProducts as jest.Mock;
const mockedCreateInvestmentProduct = createInvestmentProduct as jest.Mock;
const mockedSubmitAsset = submitAsset as jest.Mock;
const mockedGetCurrentUser = getCurrentUser as jest.Mock;
const mockedGetMyOrganization = getMyOrganization as jest.Mock;

const sampleAssets = [
  {
    id: "asset-jed-1",
    name: "Al Hamdaniyah Commercial Hub",
    type: "COMMERCIAL",
    location: "Jeddah",
    stage: "Approved",
    target: 5000000,
    raised: 2500000,
    roi: 11.5,
    investors: 14,
    legalReviewStatus: "APPROVED",
    shariahReviewStatus: "APPROVED",
  },
  {
    id: "asset-ruh-2",
    name: "Riyadh Logistics Park",
    type: "INDUSTRIAL",
    location: "Riyadh",
    stage: "DRAFT",
    target: 8000000,
    raised: 0,
    roi: 9.5,
    investors: 0,
    legalReviewStatus: "PENDING_REVIEW",
    shariahReviewStatus: "PENDING_REVIEW",
  },
];

const sampleProducts = [
  {
    id: "prod-1",
    assetId: "asset-jed-1",
    productName: "Jeddah Commercial Murabaha Tranche A",
    offeringStructure: "MURABAHA",
    minimumInvestment: 25000,
    targetRaise: 2500000,
    durationMonths: 24,
    expectedYield: 11.5,
    managementFeePercent: 1.5,
    eligibilityTier: "INSTITUTIONAL",
    riskDisclosureSummary: "Standard Murabaha disclosure",
    legalReviewStatus: "APPROVED",
    shariahReviewStatus: "APPROVED",
    offeringStatus: "ACTIVE",
  },
];

describe("Partner Assets & Investment Products Suite", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    mockedGetPartnerAssets.mockResolvedValue(sampleAssets);
    mockedGetPartnerInvestmentProducts.mockResolvedValue(sampleProducts);
    mockedGetMyOrganization.mockResolvedValue({
      currentRole: "ORG_ADMIN",
      organization: {
        id: "org-1",
        legalName: "Jeddah Commercial SPV",
        defaultCurrency: "SAR",
      },
    });
    mockedGetCurrentUser.mockResolvedValue({
      id: "usr-org-admin",
      role: "PARTNER",
    });
  });

  it("renders assets & products tabs, filters assets by search and stage, and disables structuring on unapproved assets", async () => {
    render(<PartnerAssetsPage />);

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "Al Hamdaniyah Commercial Hub" }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("heading", { name: "Riyadh Logistics Park" }),
      ).toBeInTheDocument();
    });

    // Approved asset enables "Structure Product"; DRAFT asset disables it
    const structureButtons = screen.getAllByRole("button", {
      name: /Structure Product/i,
    });
    expect(structureButtons[0]).not.toBeDisabled();
    expect(structureButtons[1]).toBeDisabled();

    // Search filter
    const searchInput = screen.getByPlaceholderText(
      "Search assets by title, type, or location...",
    );
    fireEvent.change(searchInput, { target: { value: "Riyadh" } });
    expect(
      screen.queryByRole("heading", { name: "Al Hamdaniyah Commercial Hub" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Riyadh Logistics Park" }),
    ).toBeInTheDocument();

    fireEvent.change(searchInput, { target: { value: "" } });

    // Stage filter
    const stageSelect = screen.getByRole("combobox");
    fireEvent.change(stageSelect, { target: { value: "Approved" } });
    expect(
      screen.getByRole("heading", { name: "Al Hamdaniyah Commercial Hub" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Riyadh Logistics Park" }),
    ).not.toBeInTheDocument();

    fireEvent.change(stageSelect, { target: { value: "" } });

    // Switch to Investment Products tab
    fireEvent.click(
      screen.getByRole("button", { name: /Investment Products \(1\)/i }),
    );
    expect(
      screen.getByText("Jeddah Commercial Murabaha Tranche A"),
    ).toBeInTheDocument();
    expect(screen.getByText("MURABAHA")).toBeInTheDocument();
  });

  it("structures a new investment product on an approved asset and refreshes lists", async () => {
    mockedCreateInvestmentProduct.mockResolvedValueOnce({
      id: "prod-2",
      assetId: "asset-jed-1",
      productName: "Al Hamdaniyah Commercial Hub — Senior Tranche B",
      offeringStructure: "IJARAH",
      minimumInvestment: 50000,
      targetRaise: 1000000,
      durationMonths: 36,
      expectedYield: 12,
      managementFeePercent: 1,
      eligibilityTier: "QUALIFIED_INVESTORS",
      riskDisclosureSummary: "Ijarah disclosure",
      legalReviewStatus: "PENDING_REVIEW",
      shariahReviewStatus: "PENDING_REVIEW",
      offeringStatus: "PENDING_APPROVAL",
    });

    render(<PartnerAssetsPage />);

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "Al Hamdaniyah Commercial Hub" }),
      ).toBeInTheDocument();
    });

    const structureButtons = screen.getAllByRole("button", {
      name: /Structure Product/i,
    });
    fireEvent.click(structureButtons[0]);

    expect(
      screen.getByRole("heading", { name: "Structure Investment Product" }),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Save Investment Product Structure" }),
    );

    await waitFor(() => {
      expect(mockedCreateInvestmentProduct).toHaveBeenCalledWith(
        "asset-jed-1",
        expect.objectContaining({
          productName: "Al Hamdaniyah Commercial Hub — Income Tranche",
          offeringStructure: "MURABAHA",
          minimumInvestment: 10000,
          targetRaise: 5000000,
          tokenSupply: 1000,
          durationMonths: 24,
          expectedYield: 11.5,
        }),
      );
      expect(
        screen.getByText(
          /Investment product saved in Pending Approval until Legal and Islamic Finance reviews are approved\./i,
        ),
      ).toBeInTheDocument();
    });
  });

  it("validates required files in SubmitAssetModal and submits FormData when files are attached", async () => {
    mockedSubmitAsset.mockResolvedValueOnce({ id: "asset-new-1" });

    render(<PartnerAssetsPage />);

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /Onboard New Asset/i }),
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Onboard New Asset/i }));
    expect(
      screen.getByRole("heading", { name: "Onboard Real-Estate Asset" }),
    ).toBeInTheDocument();

    // Fill form fields without attaching required files first
    fireEvent.change(
      screen.getByPlaceholderText("e.g. Commercial Tower — North District"),
      { target: { value: "Obhur Waterfront Tower" } },
    );
    fireEvent.change(screen.getByLabelText("Property Type"), {
      target: { value: "COMMERCIAL" },
    });
    fireEvent.change(
      screen.getByPlaceholderText(
        "Summarize property fundamentals, occupancy, and diligence readiness...",
      ),
      { target: { value: "Prime coastal commercial property in Jeddah" } },
    );
    fireEvent.change(screen.getByPlaceholderText("5000000"), {
      target: { value: "6500000" },
    });

    fireEvent.click(
      screen.getByRole("button", { name: "Submit Asset for Diligence" }),
    );

    await waitFor(() => {
      expect(
        screen.getByText("Please upload at least one property image."),
      ).toBeInTheDocument();
    });

    // Attach required file inputs
    const galleryFile = new File(["img"], "tower.jpg", { type: "image/jpeg" });
    const legalFile = new File(["pdf"], "deed.pdf", {
      type: "application/pdf",
    });
    const finFile = new File(["xlsx"], "valuation.xlsx", {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });

    const fileInputs = Array.from(
      document.querySelectorAll('input[type="file"]'),
    ) as HTMLInputElement[];

    fireEvent.change(fileInputs[0], { target: { files: [galleryFile] } });
    fireEvent.change(fileInputs[1], { target: { files: [legalFile] } });
    fireEvent.change(fileInputs[2], { target: { files: [finFile] } });

    fireEvent.click(
      screen.getByRole("button", { name: "Submit Asset for Diligence" }),
    );

    await waitFor(() => {
      expect(mockedSubmitAsset).toHaveBeenCalledTimes(1);
      const sentFormData = mockedSubmitAsset.mock.calls[0][0] as FormData;
      expect(sentFormData.get("title")).toBe("Obhur Waterfront Tower");
      expect(sentFormData.get("type")).toBe("COMMERCIAL");
      expect(sentFormData.get("totalValue")).toBe("6500000");
      expect(
        screen.getByText(
          /Real-estate asset submitted for due diligence\. Once approved, you can structure investment products against it\./i,
        ),
      ).toBeInTheDocument();
    });
  });

  it("shows organization required banner and hides writer CTA when organization is absent", async () => {
    mockedGetMyOrganization.mockResolvedValueOnce({
      organization: null,
      currentRole: null,
    });

    render(<PartnerAssetsPage />);

    await waitFor(() => {
      expect(screen.getByText(/Organization Required:/i)).toBeInTheDocument();
    });

    expect(
      screen.queryByRole("button", { name: /Onboard New Asset/i }),
    ).not.toBeInTheDocument();

    const configLink = screen.getByRole("link", {
      name: "Configure Organization",
    });
    expect(configLink).toHaveAttribute("href", "/partner/organization");
  });
});
