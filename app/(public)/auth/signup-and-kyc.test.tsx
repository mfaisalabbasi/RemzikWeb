import React from "react";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import SignupForm from "./components/SignupForm";
import KYCPage from "./kyc/page";
import {
  login,
  provisionWallet,
  registerWithKyc,
} from "@/app/integrations/api/auth";
import api from "@/app/integrations/lib/axios";
import { useRouter, useSearchParams } from "next/navigation";

jest.mock("next/navigation", () => ({
  useRouter: jest.fn(),
  useSearchParams: jest.fn(),
}));

jest.mock("@/app/integrations/api/auth", () => ({
  login: jest.fn(),
  registerWithKyc: jest.fn(),
  provisionWallet: jest.fn(),
}));

jest.mock("@/app/integrations/lib/axios", () => ({
  __esModule: true,
  default: {
    post: jest.fn(),
  },
}));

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

const mockedUseRouter = useRouter as jest.Mock;
const mockedUseSearchParams = useSearchParams as jest.Mock;
const mockedLogin = login as jest.Mock;
const mockedRegisterWithKyc = registerWithKyc as jest.Mock;
const mockedProvisionWallet = provisionWallet as jest.Mock;
const mockedApiPost = api.post as jest.Mock;

describe("Auth Signup & KYC Verification Suite", () => {
  const pushMock = jest.fn();
  const refreshMock = jest.fn();

  beforeEach(() => {
    jest.resetAllMocks();
    sessionStorage.clear();
    localStorage.clear();
    mockedUseRouter.mockReturnValue({
      push: pushMock,
      refresh: refreshMock,
    });
    mockedUseSearchParams.mockReturnValue(new URLSearchParams());
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("completes 3-step signup (account -> role -> KYC) and submits FormData via registerWithKyc", async () => {
    jest.useFakeTimers();
    mockedRegisterWithKyc.mockResolvedValueOnce({ ok: true });
    mockedLogin.mockResolvedValueOnce({
      user: { id: "u-1", role: "PARTNER" },
    });
    mockedProvisionWallet.mockResolvedValueOnce({ walletAddress: "0x123" });

    render(<SignupForm />);

    // Step 1: Basic Info
    fireEvent.change(screen.getByPlaceholderText("John Doe"), {
      target: { value: "Muhammad Faisal" },
    });
    fireEvent.change(screen.getByPlaceholderText("+966..."), {
      target: { value: "+966500000000" },
    });
    fireEvent.change(screen.getByPlaceholderText("john@email.com"), {
      target: { value: "faisal@remzik.io" },
    });
    const passwordInputs = screen.getAllByPlaceholderText(/password/i);
    fireEvent.change(passwordInputs[0], {
      target: { value: "StrongPass123!" },
    });
    fireEvent.change(passwordInputs[1], {
      target: { value: "StrongPass123!" },
    });

    fireEvent.click(screen.getByRole("button", { name: /Next Step/i }));

    // Step 2: Role Selection
    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "Select Your Role" }),
      ).toBeInTheDocument();
    });
    fireEvent.click(screen.getByText("Issuer Partner"));
    fireEvent.click(
      screen.getByRole("button", { name: /Next: Identity Verification/i }),
    );

    // Step 3: KYC Fields
    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "Identity Verification" }),
      ).toBeInTheDocument();
    });

    fireEvent.change(screen.getByPlaceholderText("John Doe"), {
      target: { value: "Muhammad Faisal Abbasi" },
    });
    const dateInput = document.querySelector(
      'input[type="date"]',
    ) as HTMLInputElement;
    fireEvent.change(dateInput, { target: { value: "1999-05-10" } });

    const fileInputs = Array.from(
      document.querySelectorAll('input[type="file"]'),
    ) as HTMLInputElement[];
    const idFile = new File(["id-bytes"], "iqama.pdf", {
      type: "application/pdf",
    });
    const addrFile = new File(["addr-bytes"], "bill.png", {
      type: "image/png",
    });

    fireEvent.change(fileInputs[0], { target: { files: [idFile] } });
    fireEvent.change(fileInputs[1], { target: { files: [addrFile] } });

    fireEvent.click(screen.getByRole("button", { name: "Finalize & Submit" }));

    await waitFor(() => {
      expect(mockedRegisterWithKyc).toHaveBeenCalledTimes(1);
      const fd = mockedRegisterWithKyc.mock.calls[0][0] as FormData;
      expect(fd.get("name")).toBe("Muhammad Faisal");
      expect(fd.get("email")).toBe("faisal@remzik.io");
      expect(fd.get("role")).toBe("PARTNER");
      expect(fd.get("fullName")).toBe("Muhammad Faisal Abbasi");
      expect(fd.get("dob")).toBe("1999-05-10");
      expect(fd.get("idDocument")).toBe(idFile);
      expect(fd.get("addressProof")).toBe(addrFile);
    });

    await waitFor(() => {
      expect(mockedLogin).toHaveBeenCalledWith({
        email: "faisal@remzik.io",
        password: "StrongPass123!",
      });
      expect(mockedProvisionWallet).toHaveBeenCalledTimes(1);
    });

    act(() => {
      jest.advanceTimersByTime(1500);
    });

    expect(localStorage.getItem("remzik_preferred_portal")).toBe("PARTNER");
  });

  it("handles lightweight team signup when next points to /invitations/accept", async () => {
    jest.useFakeTimers();
    mockedUseSearchParams.mockReturnValue(
      new URLSearchParams(
        "email=team@jeddahspv.sa&next=%2Finvitations%2Faccept%3Ftoken%3Dabc",
      ),
    );
    mockedApiPost.mockResolvedValueOnce({ data: { ok: true } });
    mockedLogin.mockResolvedValueOnce({ user: { id: "u-2", role: "PARTNER" } });
    mockedProvisionWallet.mockResolvedValueOnce({});

    render(<SignupForm />);

    expect(
      screen.getByRole("heading", { name: "Create Team Account" }),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText("John Doe"), {
      target: { value: "Team Member" },
    });
    fireEvent.change(screen.getByPlaceholderText("+966..."), {
      target: { value: "+966501112233" },
    });
    const passwordInputs = screen.getAllByPlaceholderText(/password/i);
    fireEvent.change(passwordInputs[0], { target: { value: "TeamPass123!" } });
    fireEvent.change(passwordInputs[1], { target: { value: "TeamPass123!" } });

    fireEvent.click(
      screen.getByRole("button", { name: /Create Account & Continue/i }),
    );

    await waitFor(() => {
      expect(mockedApiPost).toHaveBeenCalledWith("/users/signup", {
        name: "Team Member",
        phone: "+966501112233",
        email: "team@jeddahspv.sa",
        password: "TeamPass123!",
        role: "PARTNER",
      });
    });

    expect(mockedRegisterWithKyc).not.toHaveBeenCalled();
    expect(localStorage.getItem("remzik_preferred_portal")).toBe("PARTNER");
  });

  it("submits KYCPage, fetches /auth/me, and redirects INVESTOR users", async () => {
    const fetchMock = jest
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        text: async () => JSON.stringify({ submitted: true }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ id: "u-10", role: "INVESTOR" }),
      });

    global.fetch = fetchMock as unknown as typeof fetch;

    const onComplete = jest.fn();
    render(<KYCPage role="INVESTOR" onComplete={onComplete} />);

    fireEvent.change(screen.getByPlaceholderText("John Doe"), {
      target: { value: "Tariq Al-Harbi" },
    });
    const dateInput = document.querySelector(
      'input[type="date"]',
    ) as HTMLInputElement;
    fireEvent.change(dateInput, { target: { value: "1995-01-15" } });

    const fileInputs = Array.from(
      document.querySelectorAll('input[type="file"]'),
    ) as HTMLInputElement[];
    fireEvent.change(fileInputs[0], {
      target: {
        files: [new File(["id"], "id.png", { type: "image/png" })],
      },
    });
    fireEvent.change(fileInputs[1], {
      target: {
        files: [new File(["proof"], "proof.pdf", { type: "application/pdf" })],
      },
    });

    fireEvent.click(screen.getByRole("button", { name: "Submit KYC" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(2);
      expect(onComplete).toHaveBeenCalledTimes(1);
      expect(pushMock).toHaveBeenCalledWith("/investor");
      expect(refreshMock).toHaveBeenCalledTimes(1);
    });
  });

  it("navigates to /auth/login when clicking Skip for now on KYCPage", () => {
    render(<KYCPage role="PARTNER" />);
    fireEvent.click(screen.getByRole("button", { name: "Skip for now" }));
    expect(pushMock).toHaveBeenCalledWith("/auth/login");
  });
});
