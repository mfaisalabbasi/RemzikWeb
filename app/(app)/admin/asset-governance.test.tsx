import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { AssetGovernance } from "./components/assets/AssetGovernance";

describe("AssetGovernance Compliance & Tokenization Suite", () => {
  const onActionMock = jest.fn();
  const onSelectProductMock = jest.fn();
  const fetchMock = jest.fn();
  const confirmSpy = jest.spyOn(window, "confirm");
  const alertSpy = jest.spyOn(window, "alert");
  const promptSpy = jest.spyOn(window, "prompt");

  const baseAsset = {
    id: "asset-900",
    status: "PENDING",
    totalValue: 10000000,
    governanceAddress: "0xGovContract123456789012345678901234567890",
    products: [
      {
        id: "prod-1",
        productName: "Al Hamdaniyah Senior Tranche",
        offeringStructure: "MURABAHA",
        targetRaise: 6000000,
        tokenSupply: 60000,
        unitPrice: 100,
        tokenAddress: null,
        governanceAddress: "0xGovContract123456789012345678901234567890",
        legalReviewStatus: "PENDING_REVIEW",
        shariahReviewStatus: "PENDING_REVIEW",
        offeringStatus: "DRAFT",
      },
      {
        id: "prod-2",
        productName: "Jeddah Commercial Junior Tranche",
        offeringStructure: "MUDARABAH",
        targetRaise: 4000000,
        tokenSupply: 40000,
        unitPrice: 100,
        tokenAddress: "0xTokenAddressAlreadyDeployed",
        legalReviewStatus: "APPROVED",
        shariahReviewStatus: "APPROVED",
        offeringStatus: "LIVE",
      },
    ],
  };

  beforeEach(() => {
    jest.resetAllMocks();
    process.env.NEXT_PUBLIC_API_URL = "https://api.remzik.test";
    global.fetch = fetchMock as unknown as typeof fetch;
    confirmSpy.mockReturnValue(true);
    alertSpy.mockImplementation(() => {});
    promptSpy.mockReturnValue("Compliance check failed");
  });

  afterAll(() => {
    confirmSpy.mockRestore();
    alertSpy.mockRestore();
    promptSpy.mockRestore();
  });

  it("approves physical asset diligence via PATCH /admin/assets/:id/status and calls onAction", async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ status: "APPROVED" }),
    });

    render(<AssetGovernance asset={baseAsset} onAction={onActionMock} />);

    fireEvent.click(
      screen.getByRole("button", { name: "Approve Physical Asset" }),
    );

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "https://api.remzik.test/admin/assets/asset-900/status",
        expect.objectContaining({
          method: "PATCH",
          credentials: "include",
          body: JSON.stringify({
            status: "APPROVED",
            rejectionReason: null,
          }),
        }),
      );
      expect(onActionMock).toHaveBeenCalledTimes(1);
    });
  });

  it("blocks tokenization until asset, legal, and shariah gates are approved, then initializes tokenization", async () => {
    const approvedReadyAsset = {
      ...baseAsset,
      status: "APPROVED",
      products: [
        {
          ...baseAsset.products[0],
          legalReviewStatus: "APPROVED",
          shariahReviewStatus: "APPROVED",
        },
      ],
    };

    const { rerender } = render(
      <AssetGovernance asset={baseAsset} onAction={onActionMock} />,
    );

    const tokenizeBtn = screen.getByRole("button", {
      name: "Initialize Tokenization",
    });
    expect(tokenizeBtn).toBeDisabled();

    rerender(
      <AssetGovernance asset={approvedReadyAsset} onAction={onActionMock} />,
    );

    const enabledTokenizeBtn = screen.getByRole("button", {
      name: "Initialize Tokenization",
    });
    expect(enabledTokenizeBtn).not.toBeDisabled();

    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ ok: true }),
    });

    fireEvent.click(enabledTokenizeBtn);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "https://api.remzik.test/tokenization/products/prod-1",
        expect.objectContaining({
          method: "POST",
          credentials: "include",
          body: JSON.stringify({
            totalShares: 60000,
            sharePrice: 100,
          }),
        }),
      );
      expect(onActionMock).toHaveBeenCalledTimes(1);
    });
  });

  it("updates legal and shariah review gates and switches tranches via controlled callback", async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ ok: true }),
    });

    render(
      <AssetGovernance
        asset={baseAsset}
        onAction={onActionMock}
        selectedProductId="prod-1"
        onSelectProduct={onSelectProductMock}
      />,
    );

    const approveButtons = screen.getAllByRole("button", { name: "Approve" });
    fireEvent.click(approveButtons[0]);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "https://api.remzik.test/products/prod-1/reviews",
        expect.objectContaining({
          method: "PATCH",
          body: JSON.stringify({ legalReviewStatus: "APPROVED" }),
        }),
      );
      expect(onActionMock).toHaveBeenCalledTimes(1);
    });

    fireEvent.change(screen.getByLabelText("Active Investment Tranche"), {
      target: { value: "prod-2" },
    });
    expect(onSelectProductMock).toHaveBeenCalledWith("prod-2");
  });

  it("submits governance proposals when governance address is active", async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ proposalId: 1 }),
    });

    render(<AssetGovernance asset={baseAsset} onAction={onActionMock} />);

    fireEvent.change(
      screen.getByPlaceholderText("Proposal action (e.g., RENOVATION, BUYOUT)"),
      { target: { value: "RENOVATION" } },
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Submit Proposal On-Chain" }),
    );

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "https://api.remzik.test/governance/asset-900/propose",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({
            desc: "RENOVATION",
            duration: 86400,
            productId: "prod-1",
          }),
        }),
      );
      expect(onActionMock).toHaveBeenCalledTimes(1);
    });
  });
});
