import React from "react";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import PartnerWalletPage from "./wallet/page";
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
    role,
    currency,
  }: {
    data: {
      availableBalance: number;
      lockedBalance: number;
      pendingPayout: number;
      totalEarned: number;
      balance: number;
      currency: string;
    };
    role: string;
    currency: string;
  }) => (
    <div data-testid="wallet-summary">
      Role: {role} | Currency: {currency} | Available: {data.availableBalance} |
      Locked: {data.lockedBalance} | Pending: {data.pendingPayout} | Earned:{" "}
      {data.totalEarned}
    </div>
  ),
}));

jest.mock("./components/wallet/WalletActions", () => ({
  __esModule: true,
  default: ({
    onRefresh,
    role,
    currency,
    availableBalance,
  }: {
    onRefresh: () => void;
    role: string;
    currency: string;
    availableBalance: number;
  }) => (
    <div data-testid="wallet-actions">
      <span>
        Actions ({role}, {currency}, Avail: {availableBalance})
      </span>
      <button type="button" onClick={onRefresh}>
        Refresh Ledger
      </button>
    </div>
  ),
}));

jest.mock("./components/wallet/TransactionHistory", () => ({
  __esModule: true,
  default: ({
    data,
    role,
    currency,
  }: {
    data: Array<{ id: string; amount?: number }>;
    role: string;
    currency: string;
  }) => (
    <div data-testid="transaction-history">
      History ({role}, {currency}) — Count: {data.length}
    </div>
  ),
}));

const mockedGetWalletData = getWalletData as jest.Mock;
const mockedGetWalletTransactions = getWalletTransactions as jest.Mock;

describe("Partner Corporate Wallet Suite", () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("renders loading state, normalizes wallet figures, passes partner props to child widgets, and refreshes on demand", async () => {
    mockedGetWalletData
      .mockResolvedValueOnce({
        availableBalance: -50,
        lockedBalance: 120000,
        pendingPayout: 45000,
        totalEarned: 850000,
        balance: 300000,
        currency: "SAR",
      })
      .mockResolvedValueOnce({
        availableBalance: 250000,
        lockedBalance: 100000,
        pendingPayout: 15000,
        totalEarned: 900000,
        balance: 250000,
        currency: "SAR",
      });

    mockedGetWalletTransactions
      .mockResolvedValueOnce([{ id: "tx-1", amount: 50000 }])
      .mockResolvedValueOnce([
        { id: "tx-1", amount: 50000 },
        { id: "tx-2", amount: 25000 },
      ]);

    render(<PartnerWalletPage />);

    expect(
      screen.getByText("Synchronizing Remzik Corporate Ledger..."),
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText("Financial")).toBeInTheDocument();
      expect(screen.getByText("Partner Account Active")).toBeInTheDocument();
      expect(screen.getByTestId("wallet-summary")).toHaveTextContent(
        "Role: PARTNER | Currency: SAR | Available: 0 | Locked: 120000 | Pending: 45000 | Earned: 850000",
      );
      expect(screen.getByTestId("transaction-history")).toHaveTextContent(
        "History (PARTNER, SAR) — Count: 1",
      );
    });

    fireEvent.click(screen.getByRole("button", { name: "Refresh Ledger" }));

    await waitFor(() => {
      expect(mockedGetWalletData).toHaveBeenCalledTimes(2);
      expect(mockedGetWalletTransactions).toHaveBeenCalledTimes(2);
      expect(screen.getByTestId("wallet-summary")).toHaveTextContent(
        "Available: 250000",
      );
      expect(screen.getByTestId("transaction-history")).toHaveTextContent(
        "Count: 2",
      );
    });
  });

  it("polls ledger in the background every 10 seconds and handles ledger fetch errors gracefully", async () => {
    jest.useFakeTimers();
    const errorSpy = jest.spyOn(console, "error").mockImplementation(() => {});

    mockedGetWalletData
      .mockRejectedValueOnce(new Error("Ledger timeout"))
      .mockResolvedValueOnce({
        availableBalance: 100000,
        lockedBalance: 0,
        pendingPayout: 0,
        totalEarned: 100000,
        balance: 100000,
        currency: "USD",
      });

    mockedGetWalletTransactions
      .mockRejectedValueOnce(new Error("Tx timeout"))
      .mockResolvedValueOnce([{ id: "tx-poll-1" }]);

    render(<PartnerWalletPage />);

    await waitFor(() => {
      expect(mockedGetWalletData).toHaveBeenCalledTimes(1);
      expect(errorSpy).toHaveBeenCalledWith(
        "Ledger synchronization error:",
        expect.any(Error),
      );
    });

    await act(async () => {
      jest.advanceTimersByTime(10000);
    });

    await waitFor(() => {
      expect(mockedGetWalletData).toHaveBeenCalledTimes(2);
      expect(screen.getByTestId("wallet-summary")).toHaveTextContent(
        "Currency: USD | Available: 100000",
      );
      expect(screen.getByTestId("transaction-history")).toHaveTextContent(
        "History (PARTNER, USD) — Count: 1",
      );
    });

    errorSpy.mockRestore();
  });
});
