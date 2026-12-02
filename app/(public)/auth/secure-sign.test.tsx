import { TextEncoder, TextDecoder } from "util";

if (typeof globalThis.TextEncoder === "undefined") {
  Object.assign(globalThis, { TextEncoder, TextDecoder });
}

import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import SecureSignPage from "./sign/page";
import { usePrivy, useWallets } from "@privy-io/react-auth";
import { useSearchParams } from "next/navigation";

jest.mock("@privy-io/react-auth", () => ({
  usePrivy: jest.fn(),
  useWallets: jest.fn(),
}));

jest.mock("next/navigation", () => ({
  useSearchParams: jest.fn(),
}));

jest.mock("./sign/SigningPrivyWrapper", () => ({
  SigningPrivyWrapper: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="signing-privy-wrapper">{children}</div>
  ),
}));

const mockedUsePrivy = usePrivy as jest.Mock;
const mockedUseWallets = useWallets as jest.Mock;
const mockedUseSearchParams = useSearchParams as jest.Mock;

const VALID_TARGET = "0x1111111111111111111111111111111111111111";
const VALID_WALLET = "0x2222222222222222222222222222222222222222";
const VALID_TX_HASH =
  "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";

describe("SecureSignPage Suite", () => {
  const loginMock = jest.fn();
  const providerRequestMock = jest.fn();
  const getEthereumProviderMock = jest.fn();
  const postMessageBridgeMock = jest.fn();

  beforeEach(() => {
    jest.resetAllMocks();
    postMessageBridgeMock.mockReset();
    getEthereumProviderMock.mockResolvedValue({
      request: providerRequestMock,
    });

    Object.defineProperty(window, "ReactNativeWebView", {
      writable: true,
      value: { postMessage: postMessageBridgeMock },
    });

    mockedUsePrivy.mockReturnValue({
      ready: true,
      authenticated: true,
      login: loginMock,
    });

    mockedUseWallets.mockReturnValue({
      wallets: [
        {
          address: VALID_WALLET,
          getEthereumProvider: getEthereumProviderMock,
        },
      ],
    });
  });

  it("shows error state when payload is missing", async () => {
    mockedUseSearchParams.mockReturnValue(new URLSearchParams(""));

    render(<SecureSignPage />);

    await waitFor(() => {
      expect(
        screen.getByText("Missing transaction payload."),
      ).toBeInTheDocument();
    });
  });

  it("prompts for wallet connection when unauthenticated and triggers login", async () => {
    mockedUsePrivy.mockReturnValue({
      ready: true,
      authenticated: false,
      login: loginMock,
    });

    const encoded = encodeURIComponent(
      JSON.stringify({
        to: VALID_TARGET,
        data: "0x1234",
        value: "0",
        chainId: 31337,
      }),
    );

    mockedUseSearchParams.mockReturnValue(
      new URLSearchParams(`payload=${encoded}&investmentId=inv-101`),
    );

    render(<SecureSignPage />);

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Continue with Secure Wallet" }),
      ).toBeInTheDocument();
    });

    fireEvent.click(
      screen.getByRole("button", { name: "Continue with Secure Wallet" }),
    );
    expect(loginMock).toHaveBeenCalledTimes(1);
  });

  it("rejects mismatched chain ID with a clear error message", async () => {
    const encoded = encodeURIComponent(
      JSON.stringify({
        to: VALID_TARGET,
        data: "0x",
        chainId: 1,
      }),
    );

    mockedUseSearchParams.mockReturnValue(
      new URLSearchParams(`payload=${encoded}&investmentId=inv-102`),
    );

    render(<SecureSignPage />);

    await waitFor(() => {
      expect(
        screen.getByText(/Wrong blockchain network\. Expected chain 31337\./i),
      ).toBeInTheDocument();
    });
  });

  it("signs a valid transaction payload, updates status to submitted, and posts TX_SUCCESS to bridge", async () => {
    providerRequestMock.mockResolvedValueOnce(VALID_TX_HASH);

    const encoded = encodeURIComponent(
      JSON.stringify({
        to: VALID_TARGET,
        data: "0xabcdef",
        value: "1000000000000000000",
        chainId: 31337,
      }),
    );

    mockedUseSearchParams.mockReturnValue(
      new URLSearchParams(
        `payload=${encoded}&investmentId=inv-202&walletAddress=${VALID_WALLET}`,
      ),
    );

    render(<SecureSignPage />);

    await waitFor(() => {
      expect(screen.getByText("Transaction Submitted ✓")).toBeInTheDocument();
    });

    expect(providerRequestMock).toHaveBeenCalledWith({
      method: "eth_sendTransaction",
      params: [
        {
          from: VALID_WALLET.toLowerCase(),
          to: VALID_TARGET,
          data: "0xabcdef",
          value: "0xde0b6b3a7640000",
        },
      ],
    });

    expect(postMessageBridgeMock).toHaveBeenCalledTimes(1);
    const bridgePayload = JSON.parse(postMessageBridgeMock.mock.calls[0][0]);
    expect(bridgePayload).toMatchObject({
      type: "TX_SUCCESS",
      txHash: VALID_TX_HASH,
      investmentId: "inv-202",
      walletAddress: VALID_WALLET.toLowerCase(),
      isCancellation: false,
    });
  });

  it("builds claim calldata and posts CLAIM_SUCCESS for claimId flow", async () => {
    providerRequestMock.mockResolvedValueOnce(VALID_TX_HASH);

    mockedUseSearchParams.mockReturnValue(
      new URLSearchParams(
        `claimId=42&contractAddress=${VALID_TARGET}&walletAddress=${VALID_WALLET}&autoAuth=true`,
      ),
    );

    render(<SecureSignPage />);

    await waitFor(() => {
      expect(screen.getByText("Transaction Submitted ✓")).toBeInTheDocument();
    });

    const expectedCalldata = `0x4e71d92d${"42".padStart(64, "0")}`;
    expect(providerRequestMock).toHaveBeenCalledWith({
      method: "eth_sendTransaction",
      params: [
        {
          from: VALID_WALLET.toLowerCase(),
          to: VALID_TARGET,
          data: expectedCalldata,
          value: "0x0",
        },
      ],
    });

    expect(postMessageBridgeMock).toHaveBeenCalledTimes(1);
    const bridgePayload = JSON.parse(postMessageBridgeMock.mock.calls[0][0]);
    expect(bridgePayload).toMatchObject({
      type: "CLAIM_SUCCESS",
      txHash: VALID_TX_HASH,
      claimId: "42",
      walletAddress: VALID_WALLET.toLowerCase(),
    });
  });
});
