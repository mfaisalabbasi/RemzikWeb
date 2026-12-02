import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import InvestmentPage from "./invest/page";

jest.mock("@/app/integrations/Alert/Alert", () => ({
  __esModule: true,
  default: ({
    type,
    message,
    onClose,
  }: {
    type: string;
    message: string;
    onClose?: () => void;
  }) => (
    <div role="alert" data-alert-type={type}>
      <span>{message}</span>
      {onClose && (
        <button type="button" onClick={onClose}>
          Dismiss Alert
        </button>
      )}
    </div>
  ),
}));

describe("Investor Standalone Invest Page Flow", () => {
  let fetchMock: jest.Mock;
  let uuidCounter: number;

  beforeEach(() => {
    jest.clearAllMocks();
    uuidCounter = 0;
    fetchMock = jest.fn();
    global.fetch = fetchMock as unknown as typeof fetch;

    Object.defineProperty(globalThis, "crypto", {
      configurable: true,
      value: {
        randomUUID: jest.fn(() => `uuid-${++uuidCounter}`),
      },
    });
  });

  it("renders seeded assets and initial portfolio summary", () => {
    render(<InvestmentPage />);

    expect(screen.getByText("Riyadh Commercial")).toBeInTheDocument();
    expect(screen.getByText("Jeddah Tower")).toBeInTheDocument();
    expect(screen.getByText("Makkah Hotel")).toBeInTheDocument();

    expect(screen.getByText("SAR 0")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Invest" })).toHaveLength(3);
  });

  it("validates amount bounds inside InvestmentModal before posting", () => {
    render(<InvestmentPage />);

    const investButtons = screen.getAllByRole("button", { name: "Invest" });
    // Second card is Jeddah Tower (min: 10,000, max: 700,000)
    fireEvent.click(investButtons[1]);

    const input = screen.getByRole("spinbutton");
    fireEvent.change(input, { target: { value: "5000" } });
    fireEvent.click(screen.getByRole("button", { name: "Confirm & Invest" }));

    expect(
      screen.getByText("Range: SAR 10,000 - SAR 700,000"),
    ).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();

    fireEvent.change(input, { target: { value: "900000" } });
    fireEvent.click(screen.getByRole("button", { name: "Confirm & Invest" }));

    expect(
      screen.getByText("Range: SAR 10,000 - SAR 700,000"),
    ).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("submits investment, updates portfolio summary, and shows ModalSuccess", async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ id: "inv-1" }),
    });

    render(<InvestmentPage />);

    const investButtons = screen.getAllByRole("button", { name: "Invest" });
    fireEvent.click(investButtons[0]); // Riyadh Commercial (min 5000)

    const input = screen.getByRole("spinbutton");
    fireEvent.change(input, { target: { value: "15000" } });
    fireEvent.click(screen.getByRole("button", { name: "Confirm & Invest" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith("/investments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assetId: "a1",
          amount: 15000,
          transactionId: "uuid-1",
        }),
      });
    });

    await waitFor(() => {
      expect(screen.getByText("Success!")).toBeInTheDocument();
      expect(screen.getAllByText("SAR 15,000").length).toBeGreaterThan(0);
    });

    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByText("Success!")).not.toBeInTheDocument();
    expect(screen.getByText("SAR 15,000")).toBeInTheDocument();
  });

  it("handles 503 SERVICE_UNAVAILABLE across modal error and page alert", async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 503,
    });

    render(<InvestmentPage />);

    const investButtons = screen.getAllByRole("button", { name: "Invest" });
    fireEvent.click(investButtons[0]);
    fireEvent.click(screen.getByRole("button", { name: "Confirm & Invest" }));

    await waitFor(() => {
      expect(
        screen.getByText("Service is currently unavailable"),
      ).toBeInTheDocument();
      expect(
        screen.getByText(
          "Investment service is temporarily busy. Please try again in a few seconds.",
        ),
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Dismiss Alert" }));
    expect(
      screen.queryByText("Service is currently unavailable"),
    ).not.toBeInTheDocument();
  });

  it("handles non-503 failed response as INVESTMENT_FAILED", async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 400,
    });

    render(<InvestmentPage />);

    const investButtons = screen.getAllByRole("button", { name: "Invest" });
    fireEvent.click(investButtons[2]); // Makkah Hotel (min 20000)
    fireEvent.click(screen.getByRole("button", { name: "Confirm & Invest" }));

    await waitFor(() => {
      expect(screen.getByText("Investment failed")).toBeInTheDocument();
      expect(
        screen.getByText(
          "Investment failed. Please check your balance and try again.",
        ),
      ).toBeInTheDocument();
    });
  });
});
