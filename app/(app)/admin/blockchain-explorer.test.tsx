import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import BlockchainExplorer from "./blockchain/page";
import TransactionDetail from "./blockchain/[id]/page";
import { useParams, useRouter } from "next/navigation";

jest.mock("next/navigation", () => ({
  useRouter: jest.fn(),
  useParams: jest.fn(),
}));

const mockedUseRouter = useRouter as jest.Mock;
const mockedUseParams = useParams as jest.Mock;

describe("Admin Blockchain Explorer & Forensic Detail Suite", () => {
  const pushMock = jest.fn();
  const backMock = jest.fn();
  const fetchMock = jest.fn();

  beforeEach(() => {
    jest.resetAllMocks();
    process.env.NEXT_PUBLIC_API_URL = "https://api.remzik.test";
    global.fetch = fetchMock as unknown as typeof fetch;
    mockedUseRouter.mockReturnValue({
      push: pushMock,
      back: backMock,
    });
  });

  it("fetches unified explorer feed, filters on search input, and navigates to transaction detail on row click", async () => {
    fetchMock
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [
          {
            id: "ev-1",
            eventName: "TokenMinted",
            txHash: "0xabc1234567890def",
            targetId: "ast-1",
            createdAt: "2026-11-15T10:00:00.000Z",
          },
          {
            id: "ev-2",
            action: "DISTRIBUTION_APPROVED",
            txHash: null,
            targetId: "dist-44",
            createdAt: "2026-11-16T10:00:00.000Z",
          },
        ],
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [
          {
            id: "ev-1",
            eventName: "TokenMinted",
            txHash: "0xabc1234567890def",
            targetId: "ast-1",
            createdAt: "2026-11-15T10:00:00.000Z",
          },
        ],
      });

    render(<BlockchainExplorer />);

    expect(
      screen.getByRole("heading", { name: /Blockchain Explorer/i }),
    ).toBeInTheDocument();

    await screen.findByText("TokenMinted");
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.remzik.test/admin/explorer/unified?query=",
      { credentials: "include" },
    );
    expect(screen.getByText("DISTRIBUTION_APPROVED")).toBeInTheDocument();
    expect(screen.getByText("0xabc12345")).toBeInTheDocument();
    expect(screen.getByText("dist-44")).toBeInTheDocument();

    fireEvent.change(
      screen.getByPlaceholderText("Search hash or target ID..."),
      { target: { value: "0xabc" } },
    );

    const filteredMintedCell = await screen.findByText("TokenMinted");

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "https://api.remzik.test/admin/explorer/unified?query=0xabc",
        { credentials: "include" },
      );
      expect(
        screen.queryByText("DISTRIBUTION_APPROVED"),
      ).not.toBeInTheDocument();
    });

    fireEvent.click(filteredMintedCell);
    expect(pushMock).toHaveBeenCalledWith(
      "/admin/blockchain/0xabc1234567890def",
    );
  });

  it("renders forensic audit and on-chain event details in TransactionDetail", async () => {
    mockedUseParams.mockReturnValue({ id: "0xforensic999" });

    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        audit: {
          id: "aud-1",
          action: "MINT_SHARES",
          adminId: "adm-1",
          createdAt: "2026-11-20T08:30:00.000Z",
        },
        event: {
          blockNumber: 492011,
          txHash: "0xforensic999",
          createdAt: "2026-11-20T08:30:05.000Z",
        },
      }),
    });

    render(<TransactionDetail />);

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "Forensic Analysis" }),
      ).toBeInTheDocument();
      expect(screen.getByText("0xforensic999")).toBeInTheDocument();
      expect(screen.getByText(/MINT_SHARES/)).toBeInTheDocument();
      expect(screen.getByText(/492011/)).toBeInTheDocument();
      expect(screen.getByText("Verified")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Back to Explorer/i }));
    expect(backMock).toHaveBeenCalledTimes(1);
  });

  it("renders error state in TransactionDetail when fetch fails and supports returning", async () => {
    mockedUseParams.mockReturnValue({ id: "0xmissing" });
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 404,
      json: async () => ({}),
    });

    render(<TransactionDetail />);

    await waitFor(() => {
      expect(
        screen.getByText("Transaction record not found"),
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Return to Explorer" }));
    expect(backMock).toHaveBeenCalledTimes(1);
  });
});
