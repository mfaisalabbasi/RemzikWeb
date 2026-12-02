import React from "react";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import SecondaryMarketPage from "./secondary/page";
import BuyOrderModal from "./components/secondary/BuyOrderModal";
import MarketPositionCard from "./components/secondary/MarketPositionCard";
import SellPositionModal from "./components/secondary/SellPositionModal";
import api from "@/app/integrations/lib/axios";
import { useAppWallet } from "@/app/integrations/context/WalletContext";
import { useAlert } from "@/app/integrations/Alert/AlertContext";

const mockPush = jest.fn();
const mockParseUnits = jest.fn(() => BigInt("2000000000"));
const mockApproveEncode = jest.fn(() => "0xencodedapprove");
const mockTradeEncode = jest.fn(() => "0xencodedtrade");
const mockCancelEncode = jest.fn(() => "0xencodedcancel");
const mockCreateListingEncode = jest.fn(() => "0xencodedcreatelisting");

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
}));

jest.mock("@privy-io/react-auth", () => ({
  useWallets: () => ({ wallets: [] }),
}));

jest.mock("ethers", () => ({
  ethers: {
    parseUnits: (...args: unknown[]) => mockParseUnits(...args),
    Interface: jest.fn().mockImplementation(() => ({
      encodeFunctionData: (fnName: string) => {
        if (fnName === "approve") return mockApproveEncode();
        if (fnName === "cancelListing") return mockCancelEncode();
        if (fnName === "createListing") return mockCreateListingEncode();
        return mockTradeEncode();
      },
    })),
  },
}));

jest.mock("@/app/integrations/lib/axios", () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
  },
}));

jest.mock("@/app/integrations/context/WalletContext", () => ({
  useAppWallet: jest.fn(),
}));

jest.mock("@/app/integrations/Alert/AlertContext", () => ({
  useAlert: jest.fn(),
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

const mockedApiGet = api.get as jest.Mock;
const mockedApiPost = api.post as jest.Mock;
const mockedUseAppWallet = useAppWallet as jest.Mock;
const mockedUseAlert = useAlert as jest.Mock;
const showAlertMock = jest.fn();

const VALID_TOKEN_ADDRESS = "0x1111111111111111111111111111111111111111";

const createMarketFetchMock = () =>
  jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);

    if (url.includes("/investors/my-positions")) {
      return {
        ok: true,
        json: async () => [
          {
            id: "pos-1",
            assetId: "asset-1",
            assetTitle: "Jeddah Logistics Hub",
            pnl: 2500,
            products: [
              {
                id: "tr-senior-01",
                productName: "Jeddah Logistics Hub — Senior Tranche",
                units: 50,
                avgPrice: 180,
                unitPrice: 200,
                tokenAddress: VALID_TOKEN_ADDRESS,
              },
              {
                id: "tr-junior-02",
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
        json: async () => [
          {
            id: "lst-1",
            assetId: "asset-1",
            productId: "tr-senior-01",
            productName: "Senior Tranche",
            unitsForSale: "10",
            pricePerUnit: "200",
            sellerId: "user-seller",
            tokenAddress: VALID_TOKEN_ADDRESS,
            asset: { title: "Jeddah Logistics Hub" },
          },
          {
            id: "lst-own",
            assetId: "asset-1",
            productId: "tr-senior-01",
            productName: "Senior Tranche",
            unitsForSale: "5",
            pricePerUnit: "210",
            sellerId: "user-buyer",
            tokenAddress: VALID_TOKEN_ADDRESS,
            asset: { title: "Jeddah Logistics Hub" },
          },
        ],
      };
    }

    if (url.includes("/secondary-market/trade/active")) {
      return {
        ok: true,
        json: async () => [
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
        json: async () => ({
          id: "user-buyer",
          walletAddress: "0x2222222222222222222222222222222222222222",
        }),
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

    if (
      url.includes("/submit-tx") ||
      url.includes("/cancel-intent") ||
      init?.method === "DELETE"
    ) {
      return { ok: true, json: async () => ({ ok: true }) };
    }

    return { ok: true, json: async () => ({}) };
  });

describe("Investor Secondary Market Complete Suite", () => {
  let fetchMock: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.NEXT_PUBLIC_API_URL = "https://api.remzik.test";
    process.env.NEXT_PUBLIC_STABLECOIN_ADDRESS =
      "0x3333333333333333333333333333333333333333";
    process.env.NEXT_PUBLIC_MARKETPLACE_ADDRESS =
      "0x4444444444444444444444444444444444444444";
    process.env.NEXT_PUBLIC_TARGET_CHAIN_ID = "31337";

    mockedUseAlert.mockReturnValue({ showAlert: showAlertMock });
    mockedUseAppWallet.mockReturnValue({
      userWalletAddress: "0x2222222222222222222222222222222222222222",
    });

    global.confirm = jest.fn(() => true);
    global.prompt = jest.fn(() => "Delivery delay");
    global.alert = jest.fn();

    fetchMock = createMarketFetchMock();
    global.fetch = fetchMock as unknown as typeof fetch;
  });

  it("expands non-zero tranches in MarketPositionCard and filters SETTLED trades", async () => {
    render(<SecondaryMarketPage />);

    expect(screen.getByText("Syncing Remzik Liquidity...")).toBeInTheDocument();

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "Jeddah Logistics Hub" }),
      ).toBeInTheDocument();
      expect(screen.getByText("Tranche: Senior Tranche")).toBeInTheDocument();
      expect(screen.getByText("TR-TR-SENIO")).toBeInTheDocument();
    });

    // Zero-unit Junior Tranche is excluded
    expect(screen.queryByText(/Junior Tranche/i)).not.toBeInTheDocument();

    // Only LOCKED active trade is rendered; SETTLED trade is filtered out
    expect(
      screen.getByText("Jeddah Logistics Hub — Senior Tranche"),
    ).toBeInTheDocument();
    expect(screen.queryByText("Makkah Hotel Vault")).not.toBeInTheDocument();
  });

  it("opens SellPositionModal from MarketPositionCard, prepares listing, signs, and confirms", async () => {
    mockedApiPost
      .mockResolvedValueOnce({ data: { listingId: "lst-new-55" } })
      .mockResolvedValueOnce({ data: { confirmed: true } });
    mockedApiGet.mockResolvedValueOnce({
      data: { privyCustomToken: "sell-privy-token" },
    });

    render(<SecondaryMarketPage />);

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "List Units" }),
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "List Units" }));
    expect(
      screen.getByText("List Jeddah Logistics Hub — Senior Tranche"),
    ).toBeInTheDocument();

    const inputs = screen.getAllByRole("spinbutton");
    fireEvent.change(inputs[0], { target: { value: "5" } });
    fireEvent.change(inputs[1], { target: { value: "220" } });

    fireEvent.click(screen.getByRole("button", { name: "List On-Chain" }));

    await waitFor(() => {
      expect(mockedApiPost).toHaveBeenCalledWith(
        "/secondary-market/listings/prepare",
        {
          assetId: "asset-1",
          productId: "tr-senior-01",
          unitsForSale: 5,
          pricePerUnit: 220,
        },
      );
      const iframe = screen.getByTitle(
        "Secondary Listing Signer",
      ) as HTMLIFrameElement;
      expect(iframe.src).toContain("/auth/sign?");
      expect(iframe.src).toContain("listingId=lst-new-55");
    });

    await act(async () => {
      window.dispatchEvent(
        new MessageEvent("message", {
          data: {
            type: "TX_SUCCESS",
            txHash: "0xlisttx888",
          },
        }),
      );
    });

    await waitFor(() => {
      expect(mockedApiPost).toHaveBeenCalledWith(
        "/secondary-market/listings/confirm",
        {
          listingId: "lst-new-55",
          txHash: "0xlisttx888",
        },
      );
      expect(
        screen.getByText("Asset listed successfully on order book!"),
      ).toBeInTheDocument();
    });
  });

  it("validates available quantity and token address in SellPositionModal", () => {
    const onClose = jest.fn();
    const onSell = jest.fn();

    render(
      <SellPositionModal
        position={{
          id: "pos-err",
          assetId: "asset-1",
          assetTitle: "Riyadh Tower",
          quantity: 10,
          reservedUnits: 7,
          avgPrice: 100,
          currentPrice: 110,
          pnl: 100,
        }}
        tokenAddress="invalid-address"
        onClose={onClose}
        onSell={onSell}
      />,
    );

    const inputs = screen.getAllByRole("spinbutton");
    fireEvent.change(inputs[0], { target: { value: "5" } });
    fireEvent.click(screen.getByRole("button", { name: "List On-Chain" }));

    expect(
      screen.getByText(
        "Invalid quantity. You have 3 units available. (7 already listed)",
      ),
    ).toBeInTheDocument();

    fireEvent.change(inputs[0], { target: { value: "2" } });
    fireEvent.click(screen.getByRole("button", { name: "List On-Chain" }));

    expect(
      screen.getByText("Invalid tranche token contract address."),
    ).toBeInTheDocument();
  });

  it("settles active trade for buyer and files dispute", async () => {
    render(<SecondaryMarketPage />);

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /Confirm & Release/i }),
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Confirm & Release/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "https://api.remzik.test/secondary-market/trade/settle/trd-locked",
        expect.objectContaining({ method: "POST" }),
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
        expect.objectContaining({ method: "POST" }),
      );
      expect(showAlertMock).toHaveBeenCalledWith("success", "Dispute opened.");
    });
  });

  it("executes off-chain trade, on-chain atomic trade, and rolls back on TX_FAILED", async () => {
    render(<SecondaryMarketPage />);

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Buy lst-1" }),
      ).toBeInTheDocument();
    });

    // 1. Off-chain escrow execution
    fireEvent.click(screen.getByRole("button", { name: "Buy lst-1" }));
    fireEvent.click(
      screen.getByRole("button", { name: /Off-Chain Escrow Vault/i }),
    );

    await waitFor(() => {
      expect(
        screen.getByText("Intent created! Funds locked in Remzik Escrow."),
      ).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: "Close" }));

    // 2. On-chain atomic execution + TX_FAILED rollback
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

  it("validates and submits BuyOrderModal and renders negative PnL on MarketPositionCard", () => {
    const onBuy = jest.fn();
    const onClose = jest.fn();

    const { rerender } = render(
      <BuyOrderModal assetId="asset-99" onClose={onClose} onBuy={onBuy} />,
    );

    const inputs = screen.getAllByRole("spinbutton");
    fireEvent.change(inputs[0], { target: { value: "0" } });
    fireEvent.click(screen.getByRole("button", { name: "Buy" }));
    expect(global.alert).toHaveBeenCalledWith("Enter valid quantity and price");
    expect(onBuy).not.toHaveBeenCalled();

    fireEvent.change(inputs[0], { target: { value: "4" } });
    fireEvent.change(inputs[1], { target: { value: "1250" } });
    fireEvent.click(screen.getByRole("button", { name: "Buy" }));
    expect(onBuy).toHaveBeenCalledWith({
      assetId: "asset-99",
      type: "buy",
      quantity: 4,
      price: 1250,
    });

    rerender(
      <MarketPositionCard
        position={{
          id: "pos-neg",
          assetId: "asset-neg",
          assetTitle: "Coastal Villa",
          quantity: 12,
          avgPrice: 500,
          currentPrice: 450,
          pnl: -600,
        }}
        onBuy={jest.fn()}
        onSell={jest.fn()}
      />,
    );

    expect(screen.getByText("Coastal Villa")).toBeInTheDocument();
    expect(screen.getByText(/-\s*600/)).toBeInTheDocument();
  });
});
