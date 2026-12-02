import React, { Suspense } from "react";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import AssetsDirectory from "./assets/page";
import AssetDetail from "./assets/[id]/page";
import { ActionBar } from "./components/assets/Actionbar";
import { AssetContract } from "./components/assets/AssetContract";
import { AssetGrid } from "./components/assets/AssetGrid";
import { AssetLifecycleTracker } from "./components/assets/AssetLifecycleTracker";
import { AssetProgressModule } from "./components/assets/AssetProgressModule";
import { AssetValuation } from "./components/assets/AssetValuation";
import { AuditLogDisplay } from "./components/assets/AuditLogDisplay";
import { DistributionRegistry } from "./components/assets/DistributionRegistry";
import { DocumentVault } from "./components/assets/DocumentVault";
import { useAssets } from "@/app/integrations/hooks/useAssets";

jest.mock("@/app/integrations/hooks/useAssets", () => ({
  useAssets: jest.fn(),
}));

jest.mock("./components/assets/AssetSummary", () => ({
  AssetSummary: ({ asset }: { asset: { title: string } }) => (
    <div data-testid="asset-summary">{asset.title}</div>
  ),
}));

jest.mock("./components/assets/AssetGovernance", () => ({
  AssetGovernance: ({
    selectedProductId,
    onSelectProduct,
  }: {
    selectedProductId: string;
    onSelectProduct: (id: string) => void;
  }) => (
    <div data-testid="asset-governance">
      <span>Selected: {selectedProductId}</span>
      <button type="button" onClick={() => onSelectProduct("prod-2")}>
        Select Tranche 2
      </button>
    </div>
  ),
}));

jest.mock("./components/assets/MarketMetrics", () => ({
  MarketMetrics: () => <div data-testid="market-metrics">MarketMetrics</div>,
}));

jest.mock("./components/assets/MarketActivityLog", () => ({
  MarketActivityLog: () => (
    <div data-testid="market-activity-log">MarketActivityLog</div>
  ),
}));

jest.mock("./components/assets/SecondaryMarketDashboard", () => ({
  SecondaryMarketDashboard: () => (
    <div data-testid="secondary-market-dashboard">SecondaryMarketDashboard</div>
  ),
}));

const mockedUseAssets = useAssets as jest.Mock;

describe("Admin Assets Inventory & Detail Suite", () => {
  const setSearchMock = jest.fn();
  const setStatusFilterMock = jest.fn();
  const fetchMock = jest.fn();
  const writeTextMock = jest.fn();
  const openMock = jest.fn();

  beforeEach(() => {
    jest.resetAllMocks();
    process.env.NEXT_PUBLIC_API_URL = "https://api.remzik.test";
    global.fetch = fetchMock as unknown as typeof fetch;
    window.open = openMock;

    Object.defineProperty(navigator, "clipboard", {
      writable: true,
      value: { writeText: writeTextMock },
    });

    mockedUseAssets.mockReturnValue({
      assets: [
        {
          id: "ast-1001-uuid",
          title: "Al Hamdaniyah Logistics Hub",
          type: "COMMERCIAL_RWA",
          totalValue: 15000000,
          status: "APPROVED",
        },
        {
          id: "ast-2002-uuid",
          title: "Jeddah Waterfront Residences",
          type: "RESIDENTIAL_RWA",
          totalValue: 0,
          status: "PENDING",
        },
      ],
      loading: false,
      setSearch: setSearchMock,
      setStatusFilter: setStatusFilterMock,
    });
  });

  it("renders AssetsDirectory and AssetGrid with formatted SAR totals and search/filter actions", () => {
    render(<AssetsDirectory />);

    expect(
      screen.getByRole("heading", { name: "Asset Directory" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Global Asset Inventory")).toBeInTheDocument();
    expect(screen.getAllByText("AST")).toHaveLength(2);
    expect(screen.getByText("Al Hamdaniyah Logistics Hub")).toBeInTheDocument();
    expect(screen.getByText("15,000,000 SAR")).toBeInTheDocument();
    expect(screen.getByText("0 SAR")).toBeInTheDocument();

    fireEvent.change(
      screen.getByPlaceholderText("Search by ID, Name or Partner..."),
      { target: { value: "Hamdaniyah" } },
    );
    expect(setSearchMock).toHaveBeenCalledWith("Hamdaniyah");

    fireEvent.change(screen.getByRole("combobox"), {
      target: { value: "APPROVED" },
    });
    expect(setStatusFilterMock).toHaveBeenCalledWith("APPROVED");
  });

  it("shows loading state in AssetGrid when loading is true", () => {
    mockedUseAssets.mockReturnValueOnce({
      assets: [],
      loading: true,
      setSearch: setSearchMock,
      setStatusFilter: setStatusFilterMock,
    });

    render(<AssetGrid />);
    expect(screen.getByText("Loading Asset Inventory...")).toBeInTheDocument();
  });

  it("supports standalone ActionBar callbacks and AssetLifecycleTracker stages", () => {
    const onSearch = jest.fn();
    const onFilter = jest.fn();

    render(
      <>
        <ActionBar onSearch={onSearch} onFilter={onFilter} />
        <AssetLifecycleTracker />
      </>,
    );

    fireEvent.change(
      screen.getByPlaceholderText("Search by ID, Name or Partner..."),
      { target: { value: "SPV" } },
    );
    fireEvent.change(screen.getByRole("combobox"), {
      target: { value: "LIVE" },
    });

    expect(onSearch).toHaveBeenCalledWith("SPV");
    expect(onFilter).toHaveBeenCalledWith("LIVE");
    expect(screen.getByText("Tokenization Progress")).toBeInTheDocument();
    expect(screen.getByText("ORIGINATED")).toBeInTheDocument();
    expect(screen.getByText("KYC VERIFIED")).toBeInTheDocument();
    expect(screen.getByText("TOKENIZED")).toBeInTheDocument();
  });

  it("renders AssetContract in provisioning vs on-chain state and copies registry hash", () => {
    const { rerender } = render(
      <AssetContract asset={{ id: "abcdef12-3456", token: null }} />,
    );

    expect(screen.getByText("PROVISIONING")).toBeInTheDocument();
    expect(screen.getByText("REG-ABCDEF12")).toBeInTheDocument();

    fireEvent.click(screen.getByTitle("Copy Hash"));
    expect(writeTextMock).toHaveBeenCalledWith("REG-ABCDEF12");

    rerender(
      <AssetContract
        asset={{ id: "abcdef12-3456", token: { id: "tok98765-uuid" } }}
      />,
    );

    expect(screen.getByText("ON-CHAIN")).toBeInTheDocument();
    expect(screen.getByText("TRX-TOK98765")).toBeInTheDocument();
  });

  it("renders AssetProgressModule for tranche selection and combined progress", () => {
    const asset = {
      id: "ast-1",
      status: "APPROVED",
      totalValue: 1000000,
      funded: 500000,
      products: [
        {
          id: "prod-1",
          productName: "Senior Tranche",
          targetRaise: 600000,
          funded: 300000,
          tokenAddress: "0xabc",
        },
        {
          id: "prod-2",
          productName: "Junior Tranche",
          targetRaise: 400000,
          funded: 200000,
          tokenAddress: null,
        },
      ],
    };

    render(<AssetProgressModule asset={asset} selectedProductId="prod-1" />);

    expect(
      screen.getByRole("heading", { name: "Capital & Tokenization Progress" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/1\s*\/\s*2\s*Tokenized/i)).toBeInTheDocument();
    expect(screen.getByText("Senior Tranche")).toBeInTheDocument();
    expect(screen.getByText(/50\s*%/i)).toBeInTheDocument();
    expect(
      screen.getByText(/SAR 300,000\s*\/\s*SAR 600,000\s*raised/i),
    ).toBeInTheDocument();
  });

  it("renders AssetValuation, opens valuation report when present, and warns when missing", () => {
    const alertSpy = jest.spyOn(window, "alert").mockImplementation(() => {});

    const { rerender } = render(
      <AssetValuation
        asset={{
          id: "ast-1",
          totalValue: 4250000,
          status: "APPROVED",
          updatedAt: "2026-10-15T10:00:00.000Z",
          financialDocuments: [
            "https://s3.remzik.test/reports/old.pdf",
            "https://s3.remzik.test/reports/taqeem-latest.pdf",
          ],
        }}
      />,
    );

    expect(screen.getByText("4,250,000 SAR")).toBeInTheDocument();
    expect(screen.getByText("Verified")).toBeInTheDocument();
    expect(screen.getByText("2 File(s)")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /View Taqeem Certificate/i }),
    );
    expect(openMock).toHaveBeenCalledWith(
      "https://s3.remzik.test/reports/taqeem-latest.pdf",
      "_blank",
    );

    rerender(
      <AssetValuation
        asset={{
          id: "ast-2",
          totalValue: 0,
          status: "PENDING",
          updatedAt: "2026-10-15T10:00:00.000Z",
          financialDocuments: [],
        }}
      />,
    );

    expect(screen.getByText("Valuation Pending")).toBeInTheDocument();
    expect(
      screen.getByText("Missing Official Certification"),
    ).toBeInTheDocument();

    alertSpy.mockRestore();
  });

  it("fetches and displays AuditLogDisplay, DistributionRegistry, and DocumentVault rows", async () => {
    fetchMock
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [
          {
            id: "log-1",
            action: "ASSET_APPROVED",
            adminId: "admin-99887766",
            reason: "SPV verified",
            createdAt: "2026-11-01T12:00:00.000Z",
          },
        ],
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [
          {
            batchId: "dist-batch99",
            period: "Q3 2026",
            status: "PAID",
            totalAmount: 125000,
            date: "2026-10-01",
          },
        ],
      });

    render(
      <>
        <AuditLogDisplay assetId="ast-77" />
        <DistributionRegistry assetId="ast-77" />
        <DocumentVault
          asset={{
            id: "ast-77",
            status: "APPROVED",
            financialDocuments: ["https://s3.remzik.test/vault/title-deed.pdf"],
          }}
        />
      </>,
    );

    await waitFor(() => {
      expect(screen.getByText("ASSET_APPROVED")).toBeInTheDocument();
      expect(screen.getByText(/admin-99/i)).toBeInTheDocument();
      expect(screen.getByText("SPV verified")).toBeInTheDocument();
      expect(screen.getByText("Q3 2026")).toBeInTheDocument();
      expect(screen.getByText("PAID")).toBeInTheDocument();
      expect(screen.getByText("title-deed.pdf")).toBeInTheDocument();
      expect(screen.getByText("1 Files")).toBeInTheDocument();
    });
  });

  it("loads AssetDetail from params promise, renders sub-modules, and supports refresh", async () => {
    const assetPayload = {
      id: "ast-555",
      title: "Jeddah Tower SPV",
      type: "COMMERCIAL_RWA",
      totalValue: 25000000,
      status: "APPROVED",
      updatedAt: "2026-11-10T08:00:00.000Z",
      financialDocuments: ["https://s3.remzik.test/docs/audit.pdf"],
      products: [
        {
          id: "prod-1",
          productName: "Tranche A",
          targetRaise: 25000000,
          funded: 25000000,
          tokenAddress: "0x999",
        },
        {
          id: "prod-2",
          productName: "Tranche B",
          targetRaise: 10000000,
          funded: 5000000,
          tokenAddress: null,
        },
      ],
    };

    fetchMock.mockImplementation(async (url: string) => {
      if (String(url).includes("/admin/assets/ast-555/distributions")) {
        return { ok: true, json: async () => [] };
      }
      if (String(url).includes("/audit/target/ast-555")) {
        return { ok: true, json: async () => [] };
      }
      return { ok: true, json: async () => assetPayload };
    });

    const paramsPromise = Promise.resolve({ id: "ast-555" });

    await act(async () => {
      render(
        <Suspense fallback={<div>Loading params...</div>}>
          <AssetDetail params={paramsPromise} />
        </Suspense>,
      );
      await paramsPromise;
    });

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "Jeddah Tower SPV" }),
      ).toBeInTheDocument();
      expect(screen.getByText("ast-555")).toBeInTheDocument();
      expect(
        screen.getByTestId("secondary-market-dashboard"),
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Refresh Feed" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "https://api.remzik.test/admin/assets/ast-555",
        { credentials: "include" },
      );
    });
  });
});
