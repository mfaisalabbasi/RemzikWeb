import React from "react";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import DistributionsPage from "./distributions/page";
import api from "@/app/integrations/lib/axios";
import { useAppWallet } from "@/app/integrations/context/WalletContext";
import { useAlert } from "@/app/integrations/Alert/AlertContext";

const mockIsClaimed = jest.fn();
const mockGetAddress = jest.fn((addr: string) => addr);
const mockId = jest.fn(() => "0x" + "11".repeat(32));
const mockEncodeFunctionData = jest.fn(() => "0xencodedclaimcalldata");

jest.mock("ethers", () => ({
  ethers: {
    JsonRpcProvider: jest.fn().mockImplementation(() => ({})),
    Contract: jest.fn().mockImplementation(() => ({
      isClaimed: (...args: unknown[]) => mockIsClaimed(...args),
    })),
    Interface: jest.fn().mockImplementation(() => ({
      encodeFunctionData: (...args: unknown[]) =>
        mockEncodeFunctionData(...args),
    })),
    id: (...args: unknown[]) => mockId(...args),
    getAddress: (...args: unknown[]) => mockGetAddress(...args),
  },
}));

jest.mock("@/app/integrations/lib/axios", () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
    patch: jest.fn(),
  },
}));

jest.mock("@/app/integrations/context/WalletContext", () => ({
  useAppWallet: jest.fn(),
}));

jest.mock("@/app/integrations/Alert/AlertContext", () => ({
  useAlert: jest.fn(),
}));

const mockedApiGet = api.get as jest.Mock;
const mockedApiPost = api.post as jest.Mock;
const mockedApiPatch = api.patch as jest.Mock;
const mockedUseAppWallet = useAppWallet as jest.Mock;
const mockedUseAlert = useAlert as jest.Mock;
const showAlertMock = jest.fn();

const sampleDistributions = [
  {
    id: "dist-1",
    batchId: "batch-ready-001",
    productId: "prod-1",
    trancheName: "Jeddah Logistics Hub — Senior Tranche",
    period: "2026-10-01T00:00:00.000Z",
    amount: 2500,
    status: "READY",
    asset: {
      title: "Jeddah Logistics Hub",
      location: "Jeddah, KSA",
      assetType: "Logistics",
      yieldRate: "11.5% APY",
    },
  },
  {
    id: "dist-2",
    batchId: "batch-paid-002",
    productId: "prod-2",
    trancheName: "Growth Tranche",
    period: "2026-09-01T00:00:00.000Z",
    amount: 4000,
    status: "PAID",
    asset: {
      title: "Riyadh Tower Vault",
      location: "Riyadh, KSA",
      assetType: "Commercial",
      yieldRate: "9.5% APY",
    },
  },
];

describe("Investor Yield Distributions Page", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedUseAppWallet.mockReturnValue({
      userWalletAddress: "0xAbCdEf1234567890123456789012345678901234",
    });
    mockedUseAlert.mockReturnValue({ showAlert: showAlertMock });
    mockIsClaimed.mockResolvedValue(false);
    mockGetAddress.mockImplementation((addr: string) => addr);
    mockId.mockReturnValue("0x" + "11".repeat(32));
    mockEncodeFunctionData.mockReturnValue("0xencodedclaimcalldata");
  });

  it("loads distributions, computes totals, and filters by tab and search query", async () => {
    mockedApiGet.mockResolvedValueOnce({ data: sampleDistributions });

    render(<DistributionsPage />);

    expect(
      screen.getByText("Synchronizing cryptographic proofs..."),
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText("Jeddah Logistics Hub")).toBeInTheDocument();
      expect(screen.getByText("Riyadh Tower Vault")).toBeInTheDocument();
    });

    // Each amount appears once in the metrics summary and once on its distribution card
    expect(screen.getAllByText("SAR 4,000.00")).toHaveLength(2);
    expect(screen.getAllByText("SAR 2,500.00")).toHaveLength(2);
    expect(screen.getByText(/Tranche: Senior Tranche/i)).toBeInTheDocument();

    // Filter by search query
    const searchInput = screen.getByPlaceholderText(
      /Filter by asset, tranche, location, or batch ID/i,
    );
    fireEvent.change(searchInput, { target: { value: "Riyadh" } });
    expect(screen.queryByText("Jeddah Logistics Hub")).not.toBeInTheDocument();
    expect(screen.getByText("Riyadh Tower Vault")).toBeInTheDocument();

    // Clear search and filter by Claimed tab
    fireEvent.change(searchInput, { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: "Claimed" }));
    expect(screen.queryByText("Jeddah Logistics Hub")).not.toBeInTheDocument();
    expect(screen.getByText("Riyadh Tower Vault")).toBeInTheDocument();
  });

  it("updates distribution routing preference when toggled", async () => {
    mockedApiGet.mockResolvedValueOnce({ data: [] });
    mockedApiPatch.mockResolvedValueOnce({ data: { ok: true } });

    render(<DistributionsPage />);
    await waitFor(() => {
      expect(screen.getByText("No distributions found")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "On-Chain Direct" }));

    await waitFor(() => {
      expect(mockedApiPatch).toHaveBeenCalledWith(
        "/investors/profile",
        { distributionMode: "ON_CHAIN" },
        { withCredentials: true },
      );
      expect(showAlertMock).toHaveBeenCalledWith(
        "success",
        "Yield routing preference updated successfully.",
      );
    });
  });

  it("verifies proof, opens signing iframe, and confirms claim on CLAIM_SUCCESS", async () => {
    mockedApiGet
      .mockResolvedValueOnce({ data: sampleDistributions })
      .mockResolvedValueOnce({
        data: {
          batchId: "batch-ready-001",
          account: "0xAbCdEf1234567890123456789012345678901234",
          amount: "2500000000000000000000",
          proof: ["0x" + "22".repeat(32)],
          status: "READY",
        },
      })
      .mockResolvedValueOnce({
        data: { privyCustomToken: "claim-privy-token" },
      })
      .mockResolvedValueOnce({ data: sampleDistributions });

    mockedApiPost.mockResolvedValueOnce({ data: { confirmed: true } });

    render(<DistributionsPage />);

    await waitFor(() => {
      expect(screen.getByText("Jeddah Logistics Hub")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Check Yield/i }));
    expect(screen.getByText("Yield Notary Certificate")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /Execute On-Chain Claim/i }),
    );

    await waitFor(() => {
      expect(mockedApiGet).toHaveBeenCalledWith(
        "/distributions/proof/batch-ready-001",
        { withCredentials: true },
      );
      expect(mockedApiGet).toHaveBeenCalledWith("/auth/privy-token", {
        withCredentials: true,
      });
      const iframe = screen.getByTitle(
        "Yield Distribution Claim Signer",
      ) as HTMLIFrameElement;
      expect(iframe.src).toContain("/auth/sign?");
      expect(iframe.src).toContain("batchId=batch-ready-001");
      expect(iframe.src).toContain("token=claim-privy-token");
    });

    await act(async () => {
      window.dispatchEvent(
        new MessageEvent("message", {
          data: {
            type: "CLAIM_SUCCESS",
            batchId: "batch-ready-001",
          },
        }),
      );
    });

    await waitFor(() => {
      expect(mockedApiPost).toHaveBeenCalledWith(
        "/distributions/confirm-onchain-claim",
        { batchId: "batch-ready-001" },
        { withCredentials: true },
      );
      expect(showAlertMock).toHaveBeenCalledWith(
        "success",
        "On-chain yield claim & cryptographic signature verified!",
      );
    });
  });

  it("alerts user when yield batch is already claimed on-chain", async () => {
    mockedApiGet.mockResolvedValueOnce({ data: sampleDistributions });
    mockIsClaimed.mockResolvedValueOnce(true);

    render(<DistributionsPage />);

    await waitFor(() => {
      expect(screen.getByText("Jeddah Logistics Hub")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Check Yield/i }));
    mockedApiGet
      .mockResolvedValueOnce({
        data: {
          batchId: "batch-ready-001",
          account: "0xAbCdEf1234567890123456789012345678901234",
          amount: "2500000000000000000000",
          proof: [],
          status: "READY",
        },
      })
      .mockResolvedValueOnce({ data: sampleDistributions });

    fireEvent.click(
      screen.getByRole("button", { name: /Execute On-Chain Claim/i }),
    );

    await waitFor(() => {
      expect(showAlertMock).toHaveBeenCalledWith(
        "info",
        "Yield for this distribution has already been claimed.",
      );
    });
  });
});
