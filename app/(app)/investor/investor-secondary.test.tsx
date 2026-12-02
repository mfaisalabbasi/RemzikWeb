import React from "react";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import SecondaryMarketPage from "./secondary/page";
import { useAlert } from "@/app/integrations/Alert/AlertContext";

const mockPush = jest.fn();
const mockParseUnits = jest.fn(() => BigInt("2000000000"));
const mockApproveEncode = jest.fn(() => "0xencodedapprove");
const mockTradeEncode = jest.fn(() => "0xencodedtrade");
const mockCancelEncode = jest.fn(() => "0xencodedcancel");

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
}));

jest.mock("@privy-io/react-auth", () => ({
  useWallets: () => ({ wallets: [] }),
}));

jest.mock("ethers", () => ({
  ethers: {
    parseUnits: (...args: unknown[]) => mockParseUnits(...args),
    Interface: jest.fn().mockImplementation((abi: string[]) => ({
      encodeFunctionData: (fnName: string) => {
        if (fnName === "approve") return mockApproveEncode();
        if (fnName === "cancelListing") return mockCancelEncode();
        return mockTradeEncode();
      },
    })),
  },
}));

jest.mock("@/app/integrations/Alert/AlertContext", () => ({
  useAlert: jest.fn(),
}));

jest.mock("./components/secondary/MarketPositionCard", () => ({
  __esModule: true,
  default: ({
    position,
    onSell,
  }: {
    position: {
      id: string;
      assetTitle?: string;
      productName?: string | null;
      quantity?: number;
    };
    onSell: () => void;
  }) => (
    <div data-testid={`position-${position.id}`}>
      <span>
        {position.assetTitle}
        {position.productName ? ` — ${position.productName}` : ""} (
        {position.quantity} units)
      </span>
      <button type="button" onClick={onSell}>
        Sell {position.id}
      </button>
    </div>
  ),
}));

jest.mock("./components/secondary/OrderBookTable", () => ({
  __esModule: true,
  default: ({
    orders,
    onBuyNow,
    onCancel,
    currentUserId,
  }: {
    orders: Array<{
      id: string;
      assetTitle: string;
      quantity: number;
      price: number;
      sellerId: string;
    }>;
    onBuyNow: (id: string) => void;
    onCancel: (id: string) => void;
    currentUserId: string | null;
  }) => (
    <div data-testid="order-book">
      {orders.map((o) => (
        <div key={o.id}>
          <span>
            {o.assetTitle} — {o.quantity} @ {o.price}
          </span>
          {o.sellerId === currentUserId ? (
            <button type="button" onClick={() => onCancel(o.id)}>
              Cancel {o.id}
            </button>
          ) : (
            <button type="button" onClick={() => onBuyNow(o.id)}>
              Buy {o.id}
            </button>
          )}
        </div>
      ))}
    </div>
  ),
}));

jest.mock("./components/secondary/SellPositionModal", () => ({
  __esModule: true,
  default: () => <div data-testid="sell-modal">Sell Position Modal</div>,
}));

jest.mock("./components/secondary/TradeSucessModal", () => ({
  __esModule: true,
  default: ({ message }: { message: string }) => (
    <div data-testid="trade-success-modal">{message}</div>
  ),
}));

const mockedUseAlert = useAlert as jest.Mock;
const showAlertMock = jest.fn();

const createMarketFetchMock = (overrides?: {
  positions?: unknown[];
  listings?: unknown[];
  trades?: unknown[];
  user?: unknown;
}) =>
  jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);

    if (url.includes("/investors/my-positions")) {
      return {
        ok: true,
        json: async () =>
          overrides?.positions ?? [
            {
              id: "pos-1",
              assetId: "asset-1",
              assetTitle: "Jeddah Logistics Hub",
              products: [
                {
                  id: "tr-1",
                  productName: "Jeddah Logistics Hub — Senior Tranche",
                  units: 50,
                  unitPrice: 200,
                  tokenAddress: "0xtoken1",
                },
                {
                  id: "tr-2",
                  productName: "Junior Tranche",
                  units: 0,
                  unitPrice: 150,
                },
              ],
            },
          ],
      };
    }

    if (url.includes("/secondary-market/listings/all")) {
      return {
        ok: true,
        json: async () =>
          overrides?.listings ?? [
            {
              id: "lst-1",
              assetId: "asset-1",
              productId: "tr-1",
              productName: "Senior Tranche",
              unitsForSale: "10",
              pricePerUnit: "200",
              sellerId: "user-seller",
              tokenAddress: "0xtoken1",
              asset: { title: "Jeddah Logistics Hub" },
            },
            {
              id: "lst-own",
              assetId: "asset-1",
              productId: "tr-1",
              productName: "Senior Tranche",
              unitsForSale: "5",
              pricePerUnit: "210",
              sellerId: "user-buyer",
              tokenAddress: "0xtoken1",
              asset: { title: "Jeddah Logistics Hub" },
            },
          ],
      };
    }

    if (url.includes("/secondary-market/trade/active")) {
      return {
        ok: true,
        json: async () =>
          overrides?.trades ?? [
            {
              id: "trd-locked",
              totalPrice: "15000",
              status: "LOCKED",
              buyer: { user: { id: "user-buyer" } },
              seller: { user: { id: "user-seller" } },
              asset: { title: "Jeddah Logistics Hub" },
              product: { productName: "Senior Tranche" },
            },
            {
              id: "trd-settled",
              totalPrice: "8000",
              status: "SETTLED",
              buyer: { user: { id: "user-buyer" } },
              seller: { user: { id: "user-seller" } },
              asset: { title: "Makkah Hotel Vault" },
            },
          ],
      };
    }

    if (url.includes("/auth/me")) {
      return {
        ok: true,
        json: async () =>
          overrides?.user ?? {
            id: "user-buyer",
            walletAddress: "0xBuyerWallet123",
          },
      };
    }

    if (
      url.includes("/secondary-market/trade/settle/") &&
      init?.method === "POST"
    ) {
      return { ok: true, json: async () => ({ settled: true }) };
    }

    if (url.endsWith("/disputes") && init?.method === "POST") {
      return { ok: true, json: async () => ({ id: "disp-1" }) };
    }

    if (
      url.includes("/secondary-market/trade/execute/") &&
      init?.method === "POST"
    ) {
      return { ok: true, json: async () => ({ id: "trd-offchain" }) };
    }

    if (
      url.endsWith("/secondary-market/trade/intent") &&
      init?.method === "POST"
    ) {
      return { ok: true, json: async () => ({ tradeId: "trd-intent-99" }) };
    }

    if (url.includes("/auth/privy-token")) {
      return {
        ok: true,
        json: async () => ({ privyCustomToken: "sec-privy-token" }),
      };
    }

    if (url.includes("/submit-tx") || url.includes("/cancel-intent")) {
      return { ok: true, json: async () => ({ ok: true }) };
    }

    return { ok: true, json: async () => ({}) };
  });

describe("Investor Secondary Market Page", () => {
  let fetchMock: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.NEXT_PUBLIC_API_URL = "https://api.remzik.test";
    process.env.NEXT_PUBLIC_STABLECOIN_ADDRESS = "0xStablecoin";
    process.env.NEXT_PUBLIC_MARKETPLACE_ADDRESS = "0xMarketplace";
    process.env.NEXT_PUBLIC_TARGET_CHAIN_ID = "31337";

    mockedUseAlert.mockReturnValue({ showAlert: showAlertMock });
    global.confirm = jest.fn(() => true);
    global.prompt = jest.fn(() => "Delivery delay");

    fetchMock = createMarketFetchMock();
    global.fetch = fetchMock as unknown as typeof fetch;
  });

  it("expands non-zero tranches, shows LOCKED active trades, and hides SETTLED ones", async () => {
    render(<SecondaryMarketPage />);

    expect(screen.getByText("Syncing Remzik Liquidity...")).toBeInTheDocument();

    await waitFor(() => {
      expect(
        screen.getByText("Jeddah Logistics Hub — Senior Tranche (50 units)"),
      ).toBeInTheDocument();
    });

    // Zero-unit Junior Tranche is filtered out
    expect(screen.queryByText(/Junior Tranche/i)).not.toBeInTheDocument();

    // Only LOCKED trade is shown; SETTLED trade is filtered out
    expect(
      screen.getByText("Jeddah Logistics Hub — Senior Tranche"),
    ).toBeInTheDocument();
    expect(screen.queryByText("Makkah Hotel Vault")).not.toBeInTheDocument();
  });

  it("settles an active trade for the buyer and opens a dispute", async () => {
    render(<SecondaryMarketPage />);

    await waitFor(() => {
      expect(screen.getByText("Confirm & Release")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Confirm & Release/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "https://api.remzik.test/secondary-market/trade/settle/trd-locked",
        expect.objectContaining({ method: "POST", credentials: "include" }),
      );
      expect(showAlertMock).toHaveBeenCalledWith(
        "success",
        "Trade finalized on-chain and funds released.",
      );
    });

    fireEvent.click(screen.getByRole("button", { name: /Dispute/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "https://api.remzik.test/disputes",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({
            referenceId: "trd-locked",
            type: "SECONDARY_TRADE",
            reason: "Delivery delay",
          }),
        }),
      );
      expect(showAlertMock).toHaveBeenCalledWith("success", "Dispute opened.");
    });
  });

  it("executes off-chain escrow trade when selected in settlement modal", async () => {
    render(<SecondaryMarketPage />);

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Buy lst-1" }),
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Buy lst-1" }));
    expect(screen.getByText("Select Settlement Routing")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /Off-Chain Escrow Vault/i }),
    );

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "https://api.remzik.test/secondary-market/trade/execute/lst-1",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({ settlementMode: "OFF_CHAIN" }),
        }),
      );
      expect(screen.getByTestId("trade-success-modal")).toHaveTextContent(
        "Intent created! Funds locked in Remzik Escrow.",
      );
    });
  });

  it("creates on-chain trade intent, opens signing iframe, and submits tx on TX_SUCCESS", async () => {
    render(<SecondaryMarketPage />);

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Buy lst-1" }),
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Buy lst-1" }));
    fireEvent.click(
      screen.getByRole("button", { name: /On-Chain Atomic Settlement/i }),
    );

    await waitFor(() => {
      const iframe = screen.getByTitle(
        "Secondary Market Signer",
      ) as HTMLIFrameElement;
      expect(iframe.src).toContain("/auth/sign?");
      expect(iframe.src).toContain("tradeId=trd-intent-99");
      expect(iframe.src).toContain("token=sec-privy-token");
    });

    await act(async () => {
      window.dispatchEvent(
        new MessageEvent("message", {
          data: {
            type: "TX_SUCCESS",
            txHash: "0xatomic777",
          },
        }),
      );
    });

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "https://api.remzik.test/secondary-market/trade/trd-intent-99/submit-tx",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({ txHash: "0xatomic777" }),
        }),
      );
      expect(screen.getByTestId("trade-success-modal")).toHaveTextContent(
        "On-chain atomic trade settled successfully!",
      );
    });
  });

  it("rolls back pending trade intent when signing iframe posts TX_FAILED", async () => {
    render(<SecondaryMarketPage />);

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Buy lst-1" }),
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Buy lst-1" }));
    fireEvent.click(
      screen.getByRole("button", { name: /On-Chain Atomic Settlement/i }),
    );

    await waitFor(() => {
      expect(screen.getByTitle("Secondary Market Signer")).toBeInTheDocument();
    });

    await act(async () => {
      window.dispatchEvent(
        new MessageEvent("message", {
          data: {
            type: "TX_FAILED",
            error: "User rejected signature",
          },
        }),
      );
    });

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "https://api.remzik.test/secondary-market/trade/trd-intent-99/cancel-intent",
        expect.objectContaining({ method: "POST" }),
      );
      expect(showAlertMock).toHaveBeenCalledWith(
        "error",
        "User rejected signature",
      );
    });
  });
});
