import React from "react";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import LoginForm from "./components/loginForm";
import {
  login,
  requestPasswordReset,
  resetPasswordWithToken,
} from "@/app/integrations/api/auth";
import {
  getMyOrganization,
  getStoredOrganizationId,
  setStoredOrganizationId,
} from "@/app/integrations/api/organization";
import { useSearchParams } from "next/navigation";

jest.mock("next/navigation", () => ({
  useSearchParams: jest.fn(),
}));

jest.mock("@/app/integrations/api/auth", () => ({
  login: jest.fn(),
  requestPasswordReset: jest.fn(),
  resetPasswordWithToken: jest.fn(),
}));

jest.mock("@/app/integrations/api/organization", () => ({
  getMyOrganization: jest.fn(),
  getStoredOrganizationId: jest.fn(),
  setStoredOrganizationId: jest.fn(),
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

const mockedUseSearchParams = useSearchParams as jest.Mock;
const mockedLogin = login as jest.Mock;
const mockedRequestPasswordReset = requestPasswordReset as jest.Mock;
const mockedResetPasswordWithToken = resetPasswordWithToken as jest.Mock;
const mockedGetMyOrganization = getMyOrganization as jest.Mock;
const mockedGetStoredOrganizationId = getStoredOrganizationId as jest.Mock;
const mockedSetStoredOrganizationId = setStoredOrganizationId as jest.Mock;

describe("Auth LoginForm Suite", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    sessionStorage.clear();
    localStorage.clear();
    mockedUseSearchParams.mockReturnValue(new URLSearchParams());
    mockedGetStoredOrganizationId.mockReturnValue(null);
    mockedGetMyOrganization.mockResolvedValue({
      organization: null,
      organizations: [],
    });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("submits credentials, resolves investor destination, and sets authenticated session state", async () => {
    jest.useFakeTimers();
    mockedLogin.mockResolvedValueOnce({
      user: { id: "usr-inv-1", role: "INVESTOR" },
    });

    render(<LoginForm />);

    fireEvent.change(screen.getByPlaceholderText("name@email.com"), {
      target: { value: "investor@remzik.io" },
    });
    fireEvent.change(screen.getByPlaceholderText("Enter password"), {
      target: { value: "SecretPass123!" },
    });

    fireEvent.click(screen.getByRole("button", { name: /^Login$/i }));

    await waitFor(() => {
      expect(mockedLogin).toHaveBeenCalledWith({
        email: "investor@remzik.io",
        password: "SecretPass123!",
      });
      expect(screen.getByText("Login successful")).toBeInTheDocument();
      expect(sessionStorage.getItem("webview_authenticated")).toBe("true");
    });

    await act(async () => {
      jest.advanceTimersByTime(300);
    });
  });

  it("resolves active organization ID and routes partner/org users", async () => {
    jest.useFakeTimers();
    mockedLogin.mockResolvedValueOnce({
      user: { id: "usr-ptr-1", role: "PARTNER" },
    });
    mockedGetMyOrganization.mockResolvedValueOnce({
      currentRole: "ORG_ADMIN",
      organization: { id: "org-jeddah-1", legalName: "Al Hamdaniyah SPV" },
      organizations: [
        {
          organizationId: "org-jeddah-1",
          organizationName: "Al Hamdaniyah SPV",
        },
      ],
    });

    render(<LoginForm />);

    fireEvent.change(screen.getByPlaceholderText("name@email.com"), {
      target: { value: "admin@hamdaniyah.sa" },
    });
    fireEvent.change(screen.getByPlaceholderText("Enter password"), {
      target: { value: "AdminPass123!" },
    });

    fireEvent.click(screen.getByRole("button", { name: /^Login$/i }));

    await waitFor(() => {
      expect(mockedGetMyOrganization).toHaveBeenCalledTimes(1);
      expect(mockedSetStoredOrganizationId).toHaveBeenCalledWith(
        "org-jeddah-1",
      );
      expect(screen.getByText("Login successful")).toBeInTheDocument();
    });

    await act(async () => {
      jest.advanceTimersByTime(300);
    });
  });

  it("translates unauthorized errors into a friendly error alert", async () => {
    mockedLogin.mockRejectedValueOnce({
      response: { data: { message: "Invalid credentials (401)" } },
    });

    render(<LoginForm />);

    fireEvent.change(screen.getByPlaceholderText("name@email.com"), {
      target: { value: "wrong@remzik.io" },
    });
    fireEvent.change(screen.getByPlaceholderText("Enter password"), {
      target: { value: "BadPassword1" },
    });

    fireEvent.click(screen.getByRole("button", { name: /^Login$/i }));

    await waitFor(() => {
      expect(
        screen.getByText("Invalid credentials. Please check and try again."),
      ).toBeInTheDocument();
    });
  });

  it("opens forgot password modal, requests reset code, and resets password with token", async () => {
    jest.useFakeTimers();
    mockedRequestPasswordReset.mockResolvedValueOnce({ ok: true });
    mockedResetPasswordWithToken.mockResolvedValueOnce({ ok: true });

    render(<LoginForm />);

    fireEvent.change(screen.getByPlaceholderText("name@email.com"), {
      target: { value: "resetme@remzik.io" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Forgot Password?" }));

    expect(
      screen.getByRole("heading", { name: "Reset Password" }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Send Code" }));

    await waitFor(() => {
      expect(mockedRequestPasswordReset).toHaveBeenCalledWith(
        "resetme@remzik.io",
      );
      expect(
        screen.getByText("Verification code sent to your email."),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("heading", { name: "Enter Verification Code" }),
      ).toBeInTheDocument();
    });

    fireEvent.change(screen.getByPlaceholderText("123456"), {
      target: { value: "654321" },
    });
    fireEvent.change(screen.getByPlaceholderText("••••••••"), {
      target: { value: "NewSecurePass99!" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Reset Password" }));

    await waitFor(() => {
      expect(mockedResetPasswordWithToken).toHaveBeenCalledWith({
        email: "resetme@remzik.io",
        token: "654321",
        newPassword: "NewSecurePass99!",
      });
      expect(
        screen.getByText("Password reset successfully! You can now log in."),
      ).toBeInTheDocument();
    });

    act(() => {
      jest.advanceTimersByTime(2000);
    });

    expect(
      screen.queryByRole("heading", { name: "Enter Verification Code" }),
    ).not.toBeInTheDocument();
  });
});
