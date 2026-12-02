import React, { Suspense } from "react";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import InvestorsPage from "./investors/page";
import InvestorDetailPage from "./investors/[id]/page";
import { InvestorGovernance } from "./components/investors/InvestorGovernance";
import { InvestorLedger } from "./components/investors/InvestorLedger";
import {
  approveInvestorKyc,
  rejectInvestorKyc,
  toggleInvestorFreeze,
} from "@/app/integrations/api/admin";

jest.mock("@/app/integrations/api/admin", () => ({
  approveInvestorKyc: jest.fn(),
  rejectInvestorKyc: jest.fn(),
  toggleInvestorFreeze: jest.fn(),
}));

jest.mock("./components/investors/InvestorGrid", () => ({
  InvestorGrid: ({
    initialData,
  }: {
    initialData: Array<{ id: string; name: string }>;
  }) => (
    <div data-testid="investor-grid">
      {initialData.map((inv) => (
        <div key={inv.id}>{inv.name}</div>
      ))}
    </div>
  ),
}));

jest.mock("./components/investors/InvestorProfileSummary", () => ({
  InvestorProfileSummary: ({ data }: { data: { name: string } }) => (
    <div data-testid="investor-profile-summary">Summary: {data.name}</div>
  ),
}));

jest.mock("./components/investors/InvestorDocuments", () => ({
  InvestorDocuments: () => (
    <div data-testid="investor-documents">InvestorDocuments</div>
  ),
}));

jest.mock("./components/investors/InvestorDirectMessage", () => ({
  InvestorDirectMessage: ({ name }: { name: string }) => (
    <div data-testid="investor-direct-message">DM: {name}</div>
  ),
}));

jest.mock("./components/investors/InvestorRecoverySection", () => ({
  InvestorRecoverySection: ({ onRefresh }: { onRefresh: () => void }) => (
    <div data-testid="investor-recovery-section">
      <button type="button" onClick={onRefresh}>
        Refresh Recovery
      </button>
    </div>
  ),
}));

const mockedApproveKyc = approveInvestorKyc as jest.Mock;
const mockedRejectKyc = rejectInvestorKyc as jest.Mock;
const mockedToggleFreeze = toggleInvestorFreeze as jest.Mock;

describe("Admin Investors Directory, Detail, Governance & Ledger Suite", () => {
  const fetchMock = jest.fn();
  const originalConfirm = window.confirm;
  const originalPrompt = window.prompt;
  const originalAlert = window.alert;
  const originalConsoleError = console.error;

  beforeAll(() => {
    console.error = (...args: unknown[]) => {
      const message = String(args[0] ?? "");
      if (message.includes("Not implemented: navigation")) {
        return;
      }
      originalConsoleError(...args);
    };
  });

  afterAll(() => {
    console.error = originalConsoleError;
    window.confirm = originalConfirm;
    window.prompt = originalPrompt;
    window.alert = originalAlert;
  });

  beforeEach(() => {
    jest.resetAllMocks();
    process.env.NEXT_PUBLIC_API_URL = "https://api.remzik.test";
    global.fetch = fetchMock as unknown as typeof fetch;
    window.confirm = jest.fn(() => true);
    window.prompt = jest.fn(() => "Blurry ID scan");
    window.alert = jest.fn();
  });

  it("fetches investors list in InvestorsPage and passes initialData to InvestorGrid", async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => [
        {
          id: "inv-1",
          name: "Tariq Al-Harbi",
          status: "APPROVED",
          totalAum: 2500000,
        },
      ],
    });

    render(<InvestorsPage />);

    expect(screen.getByText("Loading Remzik Investors...")).toBeInTheDocument();

    const gridItem = await screen.findByText("Tariq Al-Harbi");
    expect(gridItem).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Investor Management" }),
    ).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.remzik.test/admin/investors",
      { credentials: "include" },
    );
  });

  it("loads InvestorDetailPage from params promise and renders profile, ledger, and sub-sections", async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        id: "inv-88",
        userId: "usr-88",
        name: "Nadia Al-Qahtani",
        status: "APPROVED",
        isActive: true,
        ledger: [
          {
            id: "led-1",
            date: "2026-11-12T09:00:00.000Z",
            action: "SUBSCRIPTION",
            amount: 500000,
            type: "PRIMARY",
          },
        ],
        documents: [],
        recoveryRequests: [],
      }),
    });

    const paramsPromise = Promise.resolve({ id: "inv-88" });

    await act(async () => {
      render(
        <Suspense fallback={<div>Loading...</div>}>
          <InvestorDetailPage params={paramsPromise} />
        </Suspense>,
      );
      await paramsPromise;
    });

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "Nadia Al-Qahtani" }),
      ).toBeInTheDocument();
      expect(screen.getByText("● Account Active")).toBeInTheDocument();
      expect(screen.getByText("subscription")).toBeInTheDocument();
      expect(screen.getByText(/\+500,000/i)).toBeInTheDocument();
    });
  });

  it("executes KYC approval, rejection, and freeze actions in InvestorGovernance", async () => {
    mockedApproveKyc.mockResolvedValueOnce({});
    mockedRejectKyc.mockResolvedValueOnce({});
    mockedToggleFreeze.mockResolvedValueOnce({});

    const { unmount } = render(
      <InvestorGovernance id="inv-10" status="PENDING" isActive={true} />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Approve KYC" }));
    await waitFor(() => {
      expect(mockedApproveKyc).toHaveBeenCalledWith("inv-10");
    });

    fireEvent.click(screen.getByRole("button", { name: "Reject KYC" }));
    await waitFor(() => {
      expect(mockedRejectKyc).toHaveBeenCalledWith("inv-10", "Blurry ID scan");
    });

    fireEvent.click(screen.getByRole("button", { name: "Freeze Account" }));
    await waitFor(() => {
      expect(mockedToggleFreeze).toHaveBeenCalledWith(
        "inv-10",
        "Blurry ID scan",
      );
    });

    unmount();

    render(
      <InvestorGovernance id="inv-10" status="APPROVED" isActive={false} />,
    );
    expect(screen.getByText("✓ KYC Verified")).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Unfreeze Account" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/ACCOUNT IS CURRENTLY FROZEN/i),
    ).toBeInTheDocument();
  });

  it("renders InvestorLedger empty state, caps at 5 rows initially, and expands with View All", () => {
    const { rerender } = render(<InvestorLedger ledger={[]} />);
    expect(screen.getByText("No records found.")).toBeInTheDocument();

    const entries = Array.from({ length: 7 }, (_, idx) => ({
      id: `entry-${idx}`,
      date: "2026-11-10T10:00:00.000Z",
      action: idx % 2 === 0 ? "DEPOSIT" : "WITHDRAWAL",
      amount: idx % 2 === 0 ? 10000 : -2500,
      type: idx === 0 ? ("CASH" as const) : ("SECONDARY" as const),
    }));

    rerender(<InvestorLedger ledger={entries} />);

    expect(
      screen.getByRole("button", { name: "View All (7)" }),
    ).toBeInTheDocument();
    expect(screen.getByText("CASH TRANSACTION")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "View All (7)" }));
    expect(
      screen.getByRole("button", { name: "Show Less" }),
    ).toBeInTheDocument();
  });
});
