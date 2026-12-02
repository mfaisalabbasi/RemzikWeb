import React, { Suspense } from "react";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import PartnersDirectory from "./partner/page";
import PartnerDetail from "./partner/[id]/page";
import { usePartners } from "@/app/integrations/hooks/usePartners";
import { usePartnerDetail } from "@/app/integrations/hooks/usePartnerDetail";

jest.mock("@/app/integrations/hooks/usePartners", () => ({
  usePartners: jest.fn(),
}));

jest.mock("@/app/integrations/hooks/usePartnerDetail", () => ({
  usePartnerDetail: jest.fn(),
}));

jest.mock("./components/partner/ActionBar", () => ({
  ActionBar: ({
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
  }: {
    search: string;
    setSearch: (val: string) => void;
    statusFilter: string;
    setStatusFilter: (val: string) => void;
  }) => (
    <div data-testid="partner-action-bar">
      <input
        aria-label="Partner Search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <select
        aria-label="Partner Status"
        value={statusFilter}
        onChange={(e) => setStatusFilter(e.target.value)}
      >
        <option value="ALL">ALL</option>
        <option value="APPROVED">APPROVED</option>
      </select>
    </div>
  ),
}));

jest.mock("./components/partner/PartnerGrid", () => ({
  PartnerGrid: ({
    partners,
    loading,
  }: {
    partners: Array<{ id: string; companyName: string }>;
    loading: boolean;
  }) => (
    <div data-testid="partner-grid">
      {loading ? (
        <span>Loading Partners...</span>
      ) : (
        partners.map((p) => <div key={p.id}>{p.companyName}</div>)
      )}
    </div>
  ),
}));

jest.mock("./components/partner/PartnerSummary", () => ({
  PartnerSummary: ({ partner }: { partner: { companyName: string } }) => (
    <div data-testid="partner-summary">Summary: {partner.companyName}</div>
  ),
}));

jest.mock("./components/partner/PartnerGovernance", () => ({
  PartnerGovernance: ({
    partner,
    onAction,
  }: {
    partner: { id: string };
    onAction: () => void;
  }) => (
    <div data-testid="partner-governance">
      <span>Gov: {partner.id}</span>
      <button type="button" onClick={onAction}>
        Trigger Partner Action
      </button>
    </div>
  ),
}));

jest.mock("./components/partner/PartnerCommunication", () => ({
  PartnerCommunication: ({
    userId,
    companyName,
  }: {
    userId?: string;
    companyName?: string;
  }) => (
    <div data-testid="partner-communication">
      Comm: {companyName} ({userId})
    </div>
  ),
}));

jest.mock("./components/partner/AssetOriginationLedger", () => ({
  AssetOriginationLedger: ({
    assets,
  }: {
    assets: Array<{ id: string; title: string }>;
  }) => (
    <div data-testid="asset-origination-ledger">
      Originated: {assets.length}
    </div>
  ),
}));

const mockedUsePartners = usePartners as jest.Mock;
const mockedUsePartnerDetail = usePartnerDetail as jest.Mock;

describe("Admin Partners Directory & Detail Suite", () => {
  const setSearchMock = jest.fn();
  const setStatusFilterMock = jest.fn();
  const refreshMock = jest.fn();

  beforeEach(() => {
    jest.resetAllMocks();
    mockedUsePartners.mockReturnValue({
      partners: [
        {
          id: "prt-101",
          companyName: "Red Sea Developments",
          status: "APPROVED",
        },
      ],
      loading: false,
      search: "",
      setSearch: setSearchMock,
      statusFilter: "ALL",
      setStatusFilter: setStatusFilterMock,
    });
  });

  it("renders PartnersDirectory with partners and wires search and status filter actions", () => {
    render(<PartnersDirectory />);

    expect(
      screen.getByRole("heading", { name: "Partner Directory" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Active Partners")).toBeInTheDocument();
    expect(screen.getByText("Red Sea Developments")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Partner Search"), {
      target: { value: "Red Sea" },
    });
    expect(setSearchMock).toHaveBeenCalledWith("Red Sea");

    fireEvent.change(screen.getByLabelText("Partner Status"), {
      target: { value: "APPROVED" },
    });
    expect(setStatusFilterMock).toHaveBeenCalledWith("APPROVED");
  });

  it("renders loading, not-found, and wrapped partner payload states in PartnerDetail", async () => {
    mockedUsePartnerDetail.mockReturnValueOnce({
      data: null,
      loading: true,
      refresh: refreshMock,
    });

    const loadingParams = Promise.resolve({ id: "prt-101" });

    await act(async () => {
      render(
        <Suspense fallback={<div>Suspending...</div>}>
          <PartnerDetail params={loadingParams} />
        </Suspense>,
      );
      await loadingParams;
    });

    expect(
      await screen.findByText("Initializing Secure Session..."),
    ).toBeInTheDocument();

    mockedUsePartnerDetail.mockReturnValueOnce({
      data: { partner: null },
      loading: false,
      refresh: refreshMock,
    });

    const missingParams = Promise.resolve({ id: "prt-missing" });

    await act(async () => {
      render(
        <Suspense fallback={<div>Suspending...</div>}>
          <PartnerDetail params={missingParams} />
        </Suspense>,
      );
      await missingParams;
    });

    expect(
      await screen.findByText("Partner record not found."),
    ).toBeInTheDocument();

    mockedUsePartnerDetail.mockReturnValue({
      data: {
        partner: {
          id: "prt-202",
          companyName: "Al Hamdaniyah Ventures",
          user: { id: "usr-77" },
          assets: [{ id: "ast-1", title: "Logistics Hub" }],
        },
      },
      loading: false,
      refresh: refreshMock,
    });

    const validParams = Promise.resolve({ id: "prt-202" });

    await act(async () => {
      render(
        <Suspense fallback={<div>Suspending...</div>}>
          <PartnerDetail params={validParams} />
        </Suspense>,
      );
      await validParams;
    });

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "Partner Portfolio Management" }),
      ).toBeInTheDocument();
      expect(screen.getByText("ID: PRT-202")).toBeInTheDocument();
      expect(
        screen.getByText("Summary: Al Hamdaniyah Ventures"),
      ).toBeInTheDocument();
      expect(
        screen.getByText("Comm: Al Hamdaniyah Ventures (usr-77)"),
      ).toBeInTheDocument();
      expect(screen.getByText("Originated: 1")).toBeInTheDocument();
    });

    fireEvent.click(
      screen.getByRole("button", { name: "Trigger Partner Action" }),
    );
    expect(refreshMock).toHaveBeenCalledTimes(1);
  });
});
