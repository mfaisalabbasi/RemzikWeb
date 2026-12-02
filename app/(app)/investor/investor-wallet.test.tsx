import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import WalletPage from "./wallet/page";
import {
  getWalletData,
  getWalletTransactions,
} from "@/app/integrations/api/wallet";

jest.mock("@/app/integrations/api/wallet", () => ({
  getWalletData: jest.fn(),
  getWalletTransactions: jest.fn(),
}));

jest.mock("./components/wallet/WalletSummary", () => ({
  __esModule: true,
  default: ({
    data,
  }: {
    data: {
      availableBalance: number;
      lockedBalance: number;
      pendingPayout: number;
      totalEarned: number;
      balance: number;
    };
  }) => (
    <div data-testid="wallet-summary">
      <span>Available: {data.availableBalance}</span>
      <span>Locked: {data.lockedBalance}</span>
      <span>Pending: {data.pendingPayout}</span>
      <span>Earned: {data.totalEarned}</span>
      <span>Balance: {data.balance}</span>
    </div>
  ),
}));

jest.mock("./components/wallet/WalletActions", () => ({
  __esModule: true,
  default: ({ onRefresh }: { onRefresh: () => void | Promise<void> }) => (
    <div data-testid="wallet-actions">
      <button type="button" onClick={() => onRefresh()}>
        Refresh Wallet
      </button>
    </div>
  ),
}));

jest.mock("./components/wallet/TransactionHistory", () => ({
  __esModule: true,
  default: ({ data }: { data: Array<{ id: string; label?: string }> }) => (
    <div data-testid="transaction-history">
      <span>Transactions count: {data.length}</span>
      {data.map((tx) => (
        <div key={tx.id}>{tx.label || tx.id}</div>
      ))}
    </div>
  ),
}));

const mockedGetWalletData = getWalletData as jest.Mock;
const mockedGetWalletTransactions = getWalletTransactions as jest.Mock;

describe("Investor Wallet Page", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("shows loading state, fetches wallet & transactions, and renders child components", async () => {
    mockedGetWalletData.mockResolvedValueOnce({
      availableBalance: 50000,
      lockedBalance: 15000,
      pendingPayout: 4500,
      totalEarned: 18200,
      balance: 69500,
    });
    mockedGetWalletTransactions.mockResolvedValueOnce([
      { id: "tx-1", label: "Deposit SAR 50,000" },
      { id: "tx-2", label: "Yield Claim SAR 4,500" },
    ]);

    render(<WalletPage />);

    expect(
      screen.getByText("Synchronizing Remzik Ledger..."),
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByTestId("wallet-summary")).toBeInTheDocument();
      expect(screen.getByText("Available: 50000")).toBeInTheDocument();
      expect(screen.getByText("Locked: 15000")).toBeInTheDocument();
      expect(screen.getByText("Pending: 4500")).toBeInTheDocument();
      expect(screen.getByText("Earned: 18200")).toBeInTheDocument();
      expect(screen.getByText("Balance: 69500")).toBeInTheDocument();
    });

    expect(screen.getByText("Transactions count: 2")).toBeInTheDocument();
    expect(screen.getByText("Deposit SAR 50,000")).toBeInTheDocument();
    expect(screen.getByText("Yield Claim SAR 4,500")).toBeInTheDocument();
  });

  it("refreshes wallet data and transactions when WalletActions triggers onRefresh", async () => {
    mockedGetWalletData
      .mockResolvedValueOnce({
        availableBalance: 10000,
        lockedBalance: 0,
        pendingPayout: 0,
        totalEarned: 1000,
        balance: 11000,
      })
      .mockResolvedValueOnce({
        availableBalance: 25000,
        lockedBalance: 5000,
        pendingPayout: 1200,
        totalEarned: 2200,
        balance: 33400,
      });

    mockedGetWalletTransactions
      .mockResolvedValueOnce([{ id: "tx-old", label: "Initial Top-Up" }])
      .mockResolvedValueOnce([
        { id: "tx-old", label: "Initial Top-Up" },
        { id: "tx-new", label: "Secondary Settlement" },
      ]);

    render(<WalletPage />);

    await waitFor(() => {
      expect(screen.getByText("Balance: 11000")).toBeInTheDocument();
      expect(screen.getByText("Transactions count: 1")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Refresh Wallet" }));

    await waitFor(() => {
      expect(screen.getByText("Balance: 33400")).toBeInTheDocument();
      expect(screen.getByText("Transactions count: 2")).toBeInTheDocument();
      expect(screen.getByText("Secondary Settlement")).toBeInTheDocument();
    });

    expect(mockedGetWalletData).toHaveBeenCalledTimes(2);
    expect(mockedGetWalletTransactions).toHaveBeenCalledTimes(2);
  });

  it("handles API errors gracefully and omits WalletSummary when wallet is null", async () => {
    const consoleErrorSpy = jest
      .spyOn(console, "error")
      .mockImplementation(() => {});

    mockedGetWalletData.mockRejectedValueOnce(new Error("Ledger unreachable"));
    mockedGetWalletTransactions.mockResolvedValueOnce([]);

    render(<WalletPage />);

    await waitFor(() => {
      expect(
        screen.queryByText("Synchronizing Remzik Ledger..."),
      ).not.toBeInTheDocument();
    });

    expect(screen.queryByTestId("wallet-summary")).not.toBeInTheDocument();
    expect(screen.getByText("Transactions count: 0")).toBeInTheDocument();
    expect(consoleErrorSpy).toHaveBeenCalled();

    consoleErrorSpy.mockRestore();
  });
});
