"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { signupSchema } from "../../../integrations/validation/auth.schema";
import { kycSchema } from "@/app/integrations/validation/kyc.schema";
import { login, registerWithKyc } from "../../../integrations/api/auth";
import api from "../../../integrations/lib/axios";
import { z } from "zod";
import styles from "../styles/Auth.module.css";
import Alert from "../../../integrations/Alert/Alert";
import {
  ShieldCheck,
  User,
  Building2,
  ArrowRight,
  ArrowLeft,
} from "lucide-react";

type AuthFormData = z.infer<typeof signupSchema>;
type KYCFormData = z.infer<typeof kycSchema>;
type Role = "INVESTOR" | "PARTNER" | null;

const PREFERRED_PORTAL_KEY = "remzik_preferred_portal";

const setPreferredPortal = (portal: "PARTNER" | "INVESTOR") => {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(PREFERRED_PORTAL_KEY, portal);
  }
};

const getFriendlyErrorMessage = (rawMessage: unknown): string => {
  const msg = Array.isArray(rawMessage)
    ? rawMessage.join(" ").toLowerCase()
    : typeof rawMessage === "string"
      ? rawMessage.toLowerCase()
      : "";

  if (
    msg.includes("email") &&
    (msg.includes("exist") || msg.includes("already"))
  ) {
    return "An account with this email address already exists. Please try logging in instead.";
  }
  if (
    msg.includes("phone") &&
    (msg.includes("exist") || msg.includes("already"))
  ) {
    return "This phone number is already registered to another account.";
  }
  if (
    msg.includes("file") ||
    msg.includes("upload") ||
    msg.includes("document")
  ) {
    return "There was an issue uploading your verification documents. Please ensure they are valid images or PDFs under the size limit.";
  }
  if (msg.includes("network") || msg.includes("failed to fetch")) {
    return "Connection error. Please check your internet connection and try again.";
  }
  if (msg.includes("server error") || msg.includes("500")) {
    return "Our servers are experiencing a brief hiccup. Please try again shortly.";
  }

  return typeof rawMessage === "string" && rawMessage.trim() !== ""
    ? rawMessage
    : "Registration or verification failed. Please check your details and try again.";
};

const getSafeRedirectUrl = (rawTarget: string | null): string | null => {
  if (!rawTarget) return null;

  try {
    let decoded = rawTarget;
    for (let i = 0; i < 2; i++) {
      if (decoded.includes("%")) {
        decoded = decodeURIComponent(decoded);
      }
    }

    if (
      (!decoded.startsWith("/") && !decoded.startsWith("http")) ||
      decoded.startsWith("//") ||
      (decoded.includes("//") && !decoded.includes(window.location.host)) ||
      decoded.includes("\\") ||
      decoded.includes("\r") ||
      decoded.includes("\n")
    ) {
      if (decoded.startsWith("/") && !decoded.startsWith("//")) {
        return decoded;
      }
      return null;
    }

    if (decoded.startsWith("http")) {
      const url = new URL(decoded);
      if (url.origin === window.location.origin) {
        return url.pathname + url.search;
      }
      return null;
    }

    return decoded;
  } catch {
    return null;
  }
};

function SignupFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [step, setStep] = useState(1);
  const [authData, setAuthData] = useState<AuthFormData | null>(null);
  const [selectedRole, setSelectedRole] = useState<Role>(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const prefilledEmail = (searchParams.get("email") || "").trim();
  const rawNextParam =
    searchParams.get("next") || searchParams.get("callbackUrl");

  const isInvitationSignup = useMemo(() => {
    if (!rawNextParam) return false;
    try {
      let decoded = rawNextParam;
      for (let i = 0; i < 2; i++) {
        if (decoded.includes("%")) {
          decoded = decodeURIComponent(decoded);
        }
      }
      return decoded.includes("/invitations/accept");
    } catch {
      return rawNextParam.includes("/invitations/accept");
    }
  }, [rawNextParam]);

  const {
    register: regAuth,
    handleSubmit: handleAuthSubmit,
    setValue: setAuthValue,
    formState: { errors: authErrors },
  } = useForm<AuthFormData>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      email: prefilledEmail,
    },
  });

  useEffect(() => {
    if (prefilledEmail) {
      setAuthValue("email", prefilledEmail);
    }
  }, [prefilledEmail, setAuthValue]);

  const loginHref = useMemo(() => {
    const query = new URLSearchParams();
    if (rawNextParam) query.set("next", rawNextParam);
    if (prefilledEmail) query.set("email", prefilledEmail);
    const qs = query.toString();
    return qs ? `/auth/login?${qs}` : "/auth/login";
  }, [rawNextParam, prefilledEmail]);

  const {
    register: regKyc,
    handleSubmit: handleKycSubmit,
    formState: { errors: kycErrors },
  } = useForm<KYCFormData>({
    resolver: zodResolver(kycSchema),
  });

  const onAuthSubmit = async (data: AuthFormData) => {
    setError("");
    setSuccess("");

    // Invited organization team members complete lightweight signup without KYC
    if (isInvitationSignup) {
      setIsSubmitting(true);
      try {
        const normalizedEmail = data.email.trim().toLowerCase();
        await api.post("/users/signup", {
          name: data.name.trim(),
          phone: data.phone.trim(),
          email: normalizedEmail,
          password: data.password,
          role: "PARTNER",
        });

        setSuccess("Account created! Signing you in to accept invitation...");

        try {
          await login({
            email: normalizedEmail,
            password: data.password,
          });
        } catch {
          // Session cookie from /users/signup handles fallback
        }

        setPreferredPortal("PARTNER");
        const safeNext =
          getSafeRedirectUrl(rawNextParam) || "/partner/organization";

        setTimeout(() => {
          sessionStorage.removeItem("persisted_callback_url");
          window.location.replace(safeNext);
        }, 900);
      } catch (err: any) {
        const serverMessage = err?.response?.data?.message || err.message;
        setError(getFriendlyErrorMessage(serverMessage));
        setIsSubmitting(false);
      }
      return;
    }

    setAuthData(data);
    setStep(2);
  };

  const onRoleSelect = (role: Role) => {
    setSelectedRole(role);
    setStep(3);
    setError("");
  };

  const onFinalSubmit = async (kycData: KYCFormData) => {
    if (!authData || !selectedRole) {
      setStep(1);
      return;
    }

    setError("");
    setSuccess("");
    setIsSubmitting(true);

    try {
      const normalizedEmail = authData.email.trim().toLowerCase();
      const formData = new FormData();

      formData.append("name", authData.name.trim());
      formData.append("email", normalizedEmail);
      formData.append("phone", authData.phone.trim());
      formData.append("password", authData.password);
      formData.append("role", selectedRole);

      formData.append("fullName", kycData.fullName.trim());
      formData.append("dob", kycData.dob);
      if (kycData.idDocument?.[0])
        formData.append("idDocument", kycData.idDocument[0]);
      if (kycData.addressProof?.[0])
        formData.append("addressProof", kycData.addressProof[0]);

      // 1. Submit Registration (backend provisions wallet idempotently)
      const regRes = await registerWithKyc(formData);

      setSuccess("Account created and wallet provisioned!");

      // 2. Ensure session cookie is set if not already established by registration response
      if (!regRes?.accessToken) {
        try {
          await login({ email: normalizedEmail, password: authData.password });
        } catch {
          // Safe fallback if cookie was already set by /users/register-with-kyc
        }
      }

      const safeNext = getSafeRedirectUrl(rawNextParam);

      setTimeout(() => {
        if (safeNext) {
          if (safeNext.includes("/invitations/accept")) {
            setPreferredPortal("PARTNER");
          }
          sessionStorage.removeItem("persisted_callback_url");
          window.location.replace(safeNext);
          return;
        }

        switch (selectedRole) {
          case "INVESTOR":
            setPreferredPortal("INVESTOR");
            window.location.replace("/investor");
            break;
          case "PARTNER":
            setPreferredPortal("PARTNER");
            window.location.replace("/partner");
            break;
          default:
            router.push("/auth/login");
        }
      }, 1500);
    } catch (err: any) {
      const serverMessage = err?.response?.data?.message || err.message;
      setError(getFriendlyErrorMessage(serverMessage));
      setIsSubmitting(false);
    }
  };

  return (
    <section className={styles.authCard}>
      <div className={styles.badge}>
        <ShieldCheck size={13} color="#059669" />
        <span>
          {isInvitationSignup
            ? "Organization Team Onboarding"
            : "Secure Protocol Portal"}
        </span>
      </div>

      <div className={styles.header}>
        <h1>
          {step === 3
            ? "Identity Verification"
            : step === 2
              ? "Select Your Role"
              : isInvitationSignup
                ? "Create Team Account"
                : "Create Account"}
        </h1>
        <p>
          {step === 3
            ? "Complete KYC compliance verification to finalize your registration."
            : step === 2
              ? "Choose how you want to participate in the Remzik Protocol ecosystem."
              : isInvitationSignup
                ? "Set up your credentials to accept your organization invitation."
                : "Enter your credentials to establish your institutional profile."}
        </p>
      </div>

      <div className={styles.formWrapper}>
        {error && (
          <Alert type="error" message={error} onClose={() => setError("")} />
        )}
        {success && (
          <Alert
            type="success"
            message={success}
            onClose={() => setSuccess("")}
          />
        )}

        {/* STEP 1: Basic Info */}
        {step === 1 && (
          <form
            className={styles.form}
            onSubmit={handleAuthSubmit(onAuthSubmit)}
          >
            <label className={styles.field}>
              Full Name
              <input
                {...regAuth("name")}
                type="text"
                placeholder="John Doe"
                className={styles.fieldInput}
              />
              {authErrors.name && (
                <span className={styles.error}>{authErrors.name.message}</span>
              )}
            </label>

            <label className={styles.field}>
              Phone Number
              <input
                {...regAuth("phone")}
                type="tel"
                placeholder="+966..."
                className={styles.fieldInput}
              />
              {authErrors.phone && (
                <span className={styles.error}>{authErrors.phone.message}</span>
              )}
            </label>

            <label className={styles.field}>
              Email Address
              <input
                {...regAuth("email")}
                type="email"
                placeholder="john@email.com"
                readOnly={isInvitationSignup && Boolean(prefilledEmail)}
                className={styles.fieldInput}
              />
              {authErrors.email && (
                <span className={styles.error}>{authErrors.email.message}</span>
              )}
            </label>

            <label className={styles.field}>
              Password
              <input
                {...regAuth("password")}
                type="password"
                placeholder="Create password"
                className={styles.fieldInput}
              />
              {authErrors.password && (
                <span className={styles.error}>
                  {authErrors.password.message}
                </span>
              )}
            </label>

            <label className={styles.field}>
              Confirm Password
              <input
                {...regAuth("confirmPassword")}
                type="password"
                placeholder="Confirm password"
                className={styles.fieldInput}
              />
              {authErrors.confirmPassword && (
                <span className={styles.error}>
                  {authErrors.confirmPassword.message}
                </span>
              )}
            </label>

            <button
              className={styles.primary}
              type="submit"
              disabled={isSubmitting}
            >
              <span>
                {isInvitationSignup
                  ? isSubmitting
                    ? "Creating Account..."
                    : "Create Account & Continue"
                  : "Next Step"}
              </span>
              {!isSubmitting && <ArrowRight size={16} />}
            </button>

            <p className={styles.note}>
              Already registered?{" "}
              <Link href={loginHref} className={styles.link}>
                Login
              </Link>
            </p>
          </form>
        )}

        {/* STEP 2: Role Selection */}
        {step === 2 && (
          <div className={styles.form}>
            <div className={styles.roles}>
              <div
                className={`${styles.roleCard} ${selectedRole === "INVESTOR" ? styles.active : ""}`}
                onClick={() => setSelectedRole("INVESTOR")}
              >
                <div className={styles.roleIconBox}>
                  <User size={20} color="#059669" />
                </div>
                <div>
                  <h3>Investor</h3>
                  <p>
                    Access tokenized asset vaults, manage portfolio holdings,
                    and track halal yields.
                  </p>
                </div>
              </div>

              <div
                className={`${styles.roleCard} ${selectedRole === "PARTNER" ? styles.active : ""}`}
                onClick={() => setSelectedRole("PARTNER")}
              >
                <div className={styles.roleIconBox}>
                  <Building2 size={20} color="#059669" />
                </div>
                <div>
                  <h3>Issuer Partner</h3>
                  <p>
                    Submit real-world properties, structure vaults, and manage
                    distributions.
                  </p>
                </div>
              </div>
            </div>

            <button
              className={styles.primary}
              onClick={() => onRoleSelect(selectedRole)}
              disabled={!selectedRole}
            >
              <span>Next: Identity Verification</span>
              <ArrowRight size={16} />
            </button>
            <button className={styles.secondary} onClick={() => setStep(1)}>
              <ArrowLeft size={16} />
              <span>Back</span>
            </button>
          </div>
        )}

        {/* STEP 3: KYC Fields */}
        {step === 3 && (
          <form
            className={styles.form}
            onSubmit={handleKycSubmit(onFinalSubmit)}
          >
            <label className={styles.field}>
              Full Name (As per official ID)
              <input
                {...regKyc("fullName")}
                type="text"
                placeholder="John Doe"
                className={styles.fieldInput}
              />
              {kycErrors.fullName && (
                <span className={styles.error}>
                  {kycErrors.fullName.message}
                </span>
              )}
            </label>

            <label className={styles.field}>
              Date of Birth
              <input
                {...regKyc("dob")}
                type="date"
                className={styles.fieldInput}
              />
              {kycErrors.dob && (
                <span className={styles.error}>{kycErrors.dob.message}</span>
              )}
            </label>

            <label className={styles.field}>
              Identity Document (Passport / Iqama)
              <input
                {...regKyc("idDocument")}
                type="file"
                accept=".jpg,.png,.pdf"
                className={styles.fieldInput}
              />
              {kycErrors.idDocument && (
                <span className={styles.error}>
                  {kycErrors.idDocument.message as string}
                </span>
              )}
            </label>

            <label className={styles.field}>
              Proof of Address
              <input
                {...regKyc("addressProof")}
                type="file"
                accept=".jpg,.png,.pdf"
                className={styles.fieldInput}
              />
              {kycErrors.addressProof && (
                <span className={styles.error}>
                  {kycErrors.addressProof.message as string}
                </span>
              )}
            </label>

            <button
              className={styles.primary}
              type="submit"
              disabled={isSubmitting}
            >
              {isSubmitting
                ? "Securing Your Account & Wallet..."
                : "Finalize & Submit"}
            </button>
            <button
              className={styles.secondary}
              type="button"
              onClick={() => setStep(2)}
            >
              <ArrowLeft size={16} />
              <span>Back</span>
            </button>
          </form>
        )}
      </div>
    </section>
  );
}

export default function SignupForm() {
  return (
    <Suspense
      fallback={
        <div
          style={{
            color: "#F0FDF4",
            padding: "40px",
            textAlign: "center",
            backgroundColor: "#020B07",
            minHeight: "100vh",
          }}
        >
          Loading registration portal...
        </div>
      }
    >
      <SignupFormContent />
    </Suspense>
  );
}
