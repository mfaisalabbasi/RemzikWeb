import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import PartnerInvestorsPage from "./investors/page";
import {
  getPartnerInvestmentProducts,
  getPartnerInvestors,
  getWithdrawals,
} from "@/app/integrations/api/asset";

jest.mock("@/app/integrations/api/asset", () => ({
  getPartnerInvestmentProducts: jest.fn(),
  getPartnerInvestors: jest.fn(),
  getWithdrawals: jest.fn(),
}));

jest.mock("./components/investors/InvestorKPI", () => ({
  __esModule: true,
  default: ({
    investors,
    withdrawals,
    currency,
  }: {
    investors: Array<{ id: string; invested: number }>;
    withdrawals: Array<{ id: string; amount: number }>;
    currency: string;
  }) => (
    <div data-testid="investor-kpi">
      Investors: {investors.length} | Withdrawals: {withdrawals.length} |{" "}
      {currency}
    </div>
  ),
}));

jest.mock("./components/investors/InvestorLifeCycle", () => ({
  __esModule: true,
  default: ({ investor }: { investor: { name: string } }) => (
    <div data-testid="investor-lifecycle">Lifecycle: {investor.name}</div>
  ),
}));

jest.mock("./components/investors/InvestorsTable", () => ({
  __esModule: true,
  default: ({
    investors,
    onSelect,
  }: {
    investors: Array<{
      id: string;
      name: string;
      trancheName?: string | null;
      asset: string;
    }>;
    onSelect: (inv: any) => void;
  }) => (
    <div data-testid="investors-table">
      {investors.map((inv) => (
        <button key={inv.id} type="button" onClick={() => onSelect(inv)}>
          {inv.name} — {inv.asset} ({inv.trancheName || "No Tranche"})
        </button>
      ))}
    </div>
  ),
}));

jest.mock("./components/investors/WithdrawelRequests", () => ({
  __esModule: true,
  default: ({
    withdrawals,
  }: {
    withdrawals: Array<{ id: string; investorName?: string; amount: number }>;
  }) => (
    <div data-testid="withdrawals-panel">
      {withdrawals.map((w) => (
        <div key={w.id}>
          Withdrawal: {w.investorName || w.id} ({w.amount})
        </div>
      ))}
    </div>
  ),
}));

jest.mock("./components/investors/InvestorProfileDrawer", () => ({
  __esModule: true,
  default: ({
    investor,
    open,
    onClose,
  }: {
    investor: { name: string; email?: string } | null;
    open: boolean;
    onClose: () => void;
  }) =>
    open && investor ? (
      <div data-testid="investor-drawer">
        <span>Drawer Investor: {investor.name}</span>
        <button type="button" onClick={onClose}>
          Close Investor Drawer
        </button>
      </div>
    ) : null,
}));

const mockedGetPartnerInvestors = getPartnerInvestors as jest.Mock;
const mockedGetWithdrawals = getWithdrawals as jest.Mock;
const mockedGetPartnerInvestmentProducts =
  getPartnerInvestmentProducts as jest.Mock;

describe("Partner Investor Relations Suite", () => {
  const createObjectUrlMock = jest.fn();
  const revokeObjectUrlMock = jest.fn();
  const clickSpy = jest
    .spyOn(HTMLAnchorElement.prototype, "click")
    .mockImplementation(() => {});

  beforeEach(() => {
    jest.resetAllMocks();
    createObjectUrlMock.mockReturnValue("blob:mock-cap-table");
    clickSpy.mockImplementation(() => {});
    Object.defineProperty(window.URL, "createObjectURL", {
      writable: true,
      value: createObjectUrlMock,
    });
    Object.defineProperty(window.URL, "revokeObjectURL", {
      writable: true,
      value: revokeObjectUrlMock,
    });

    mockedGetPartnerInvestmentProducts.mockResolvedValue([
      { id: "tranche-1", productName: "Al Hamdaniyah Senior Tranche" },
      { id: "tranche-2", productName: "Red Sea Industrial Tranche" },
    ]);

    mockedGetPartnerInvestors.mockResolvedValue([
      {
        id: "inv-1",
        name: "Tariq Al-Harbi",
        email: "tariq@example.sa",
        assetTitle: "Al Hamdaniyah Commercial Hub",
        productId: "tranche-1",
        invested: 500000,
        ownership: "10.00%",
        kycStatus: "VERIFIED",
        status: "ACTIVE",
        currency: "SAR",
      },
      {
        id: "inv-2",
        name: "Noura Al-Qahtani",
        email: "noura@example.sa",
        assetTitle: "Red Sea Industrial Park",
        productId: "tranche-2",
        invested: 750000,
        ownership: "15.00%",
        kycStatus: "VERIFIED",
        status: "ACTIVE",
        currency: "SAR",
      },
    ]);

    mockedGetWithdrawals.mockResolvedValue([
      {
        id: "wd-1",
        investorName: "Tariq Al-Harbi",
        assetTitle: "Al Hamdaniyah Commercial Hub",
        productId: "tranche-1",
        amount: 25000,
        status: "PENDING",
      },
      {
        id: "wd-2",
        investorName: "Noura Al-Qahtani",
        assetTitle: "Red Sea Industrial Park",
        productId: "tranche-2",
        amount: 40000,
        status: "APPROVED",
      },
    ]);
  });

  afterAll(() => {
    clickSpy.mockRestore();
  });

  it("normalizes tranche names, filters by search and tranche, opens lifecycle & drawer, and exports CSV", async () => {
    render(<PartnerInvestorsPage />);

    await waitFor(() => {
      expect(
        screen.getByText(
          "Tariq Al-Harbi — Al Hamdaniyah Commercial Hub (Al Hamdaniyah Senior Tranche)",
        ),
      ).toBeInTheDocument();
      expect(
        screen.getByText(
          "Noura Al-Qahtani — Red Sea Industrial Park (Red Sea Industrial Tranche)",
        ),
      ).toBeInTheDocument();
    });

    expect(screen.getByTestId("investor-kpi")).toHaveTextContent(
      "Investors: 2 | Withdrawals: 2 | SAR",
    );

    // Filter by tranche
    const trancheSelect = screen.getByRole("combobox");
    fireEvent.change(trancheSelect, { target: { value: "tranche-1" } });

    expect(
      screen.getByText(
        "Tariq Al-Harbi — Al Hamdaniyah Commercial Hub (Al Hamdaniyah Senior Tranche)",
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(
        "Noura Al-Qahtani — Red Sea Industrial Park (Red Sea Industrial Tranche)",
      ),
    ).not.toBeInTheDocument();
    expect(screen.getByTestId("investor-kpi")).toHaveTextContent(
      "Investors: 1 | Withdrawals: 1 | SAR",
    );

    // Filter by search input (filters investors table, while tranche filter still keeps Tariq's withdrawal)
    const searchInput = screen.getByPlaceholderText(
      "Search investor, asset, tranche...",
    );
    fireEvent.change(searchInput, { target: { value: "NonExistent" } });
    expect(
      screen.queryByRole("button", { name: /Tariq Al-Harbi/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText("Withdrawal: Tariq Al-Harbi (25000)"),
    ).toBeInTheDocument();
    fireEvent.change(searchInput, { target: { value: "" } });

    // Select investor -> renders lifecycle and opens profile drawer
    fireEvent.click(
      screen.getByText(
        "Tariq Al-Harbi — Al Hamdaniyah Commercial Hub (Al Hamdaniyah Senior Tranche)",
      ),
    );
    expect(screen.getByTestId("investor-lifecycle")).toHaveTextContent(
      "Lifecycle: Tariq Al-Harbi",
    );
    expect(screen.getByTestId("investor-drawer")).toHaveTextContent(
      "Drawer Investor: Tariq Al-Harbi",
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Close Investor Drawer" }),
    );
    expect(screen.queryByTestId("investor-drawer")).not.toBeInTheDocument();

    // Export CSV
    fireEvent.click(screen.getByRole("button", { name: "Export CSV" }));
    expect(createObjectUrlMock).toHaveBeenCalledTimes(1);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(revokeObjectUrlMock).toHaveBeenCalledWith("blob:mock-cap-table");
  });
});
