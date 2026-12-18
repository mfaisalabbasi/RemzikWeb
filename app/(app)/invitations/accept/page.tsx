"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import api from "../../../integrations/lib/axios";
import { getCurrentUser } from "@/app/integrations/api/auth";
import {
  acceptOrganizationInvitation,
  declineOrganizationInvitation,
  InvitationPreviewResponse,
  previewOrganizationInvitation,
  setStoredOrganizationId,
} from "@/app/integrations/api/organization";
import { useAlert } from "@/app/integrations/Alert/AlertContext";
import {
  Building2,
  CheckCircle2,
  XCircle,
  Clock,
  ShieldAlert,
  LogIn,
  UserPlus,
  ArrowRight,
} from "lucide-react";

const PREFERRED_PORTAL_KEY = "remzik_preferred_portal";

interface SessionUser {
  id: string;
  email?: string;
  name?: string;
  role?: string;
}

async function fetchCurrentSessionUser(): Promise<SessionUser | null> {
  try {
    const authUser = await getCurrentUser();
    const payload = (authUser as any)?.user ?? authUser;
    if (payload?.id || payload?.email) {
      return payload as SessionUser;
    }
  } catch {
    // Fallback to direct endpoints if needed
  }

  for (const endpoint of ["/users/me", "/auth/me"]) {
    try {
      const res = await api.get(endpoint);
      const payload = res.data?.user ?? res.data;
      if (payload?.id || payload?.email) {
        return payload as SessionUser;
      }
    } catch {
      // Try next endpoint if route differs
    }
  }
  return null;
}

function InvitationAcceptContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showAlert } = useAlert();

  const token = (searchParams.get("token") || "").trim();

  const [loading, setLoading] = useState(true);
  const [preview, setPreview] = useState<InvitationPreviewResponse | null>(
    null,
  );
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<SessionUser | null>(null);
  const [submitting, setSubmitting] = useState<"accept" | "decline" | null>(
    null,
  );
  const [outcome, setOutcome] = useState<{
    type: "accepted" | "declined";
    message: string;
  } | null>(null);

  const loadInvitation = useCallback(
    async (isActive?: () => boolean) => {
      const canUpdate = () => (isActive ? isActive() : true);
      if (!canUpdate()) return;

      setLoading(true);
      setPreviewError(null);

      if (!token) {
        if (canUpdate()) {
          setPreviewError("Missing invitation token in URL.");
          setLoading(false);
        }
        return;
      }

      try {
        const [inviteData, sessionUser] = await Promise.all([
          previewOrganizationInvitation(token),
          fetchCurrentSessionUser(),
        ]);
        if (!canUpdate()) return;
        setPreview(inviteData);
        setCurrentUser(sessionUser);
      } catch (err: any) {
        if (!canUpdate()) return;
        setPreviewError(
          err?.response?.data?.message ||
            "Invitation link is invalid or could not be loaded.",
        );
      } finally {
        if (canUpdate()) setLoading(false);
      }
    },
    [token],
  );

  useEffect(() => {
    let active = true;
    loadInvitation(() => active);
    return () => {
      active = false;
    };
  }, [loadInvitation]);

  const returnPath = `/invitations/accept?token=${encodeURIComponent(token)}`;

  const handleGoToLogin = () => {
    const emailParam = preview?.invitedEmail
      ? `&email=${encodeURIComponent(preview.invitedEmail)}`
      : "";
    router.push(
      `/auth/login?next=${encodeURIComponent(returnPath)}${emailParam}`,
    );
  };

  const handleGoToRegister = () => {
    const emailParam = preview?.invitedEmail
      ? `&email=${encodeURIComponent(preview.invitedEmail)}`
      : "";
    router.push(
      `/auth/signup?next=${encodeURIComponent(returnPath)}${emailParam}`,
    );
  };

  const handleAccept = async () => {
    if (!token || submitting) return;
    setSubmitting("accept");
    try {
      const result = await acceptOrganizationInvitation(token);
      const pinnedOrgId =
        result?.organizationId || preview?.organizationId || null;

      if (pinnedOrgId) {
        setStoredOrganizationId(pinnedOrgId);
      }
      if (typeof window !== "undefined") {
        window.localStorage.setItem(PREFERRED_PORTAL_KEY, "PARTNER");
      }

      showAlert(
        "success",
        `Joined ${result.organizationName || preview?.organizationName || "organization"} as ${result.role}.`,
      );
      setOutcome({
        type: "accepted",
        message: `You are now an active ${result.role} member of ${result.organizationName || preview?.organizationName || "the organization"}.`,
      });
      router.replace("/partner/dashboard");
    } catch (err: any) {
      showAlert(
        "error",
        err?.response?.data?.message || "Unable to accept invitation.",
      );
    } finally {
      setSubmitting(null);
    }
  };

  const handleDecline = async () => {
    if (!token || submitting) return;
    setSubmitting("decline");
    try {
      await declineOrganizationInvitation(token);
      showAlert("success", "Organization invitation declined.");
      setOutcome({
        type: "declined",
        message: "You have declined this organization invitation.",
      });
      await loadInvitation();
    } catch (err: any) {
      showAlert(
        "error",
        err?.response?.data?.message || "Unable to decline invitation.",
      );
    } finally {
      setSubmitting(null);
    }
  };

  const normalizedSignedInEmail = (currentUser?.email || "")
    .trim()
    .toLowerCase();
  const normalizedInvitedEmail = (preview?.invitedEmail || "")
    .trim()
    .toLowerCase();
  const emailMatches =
    Boolean(normalizedSignedInEmail) &&
    normalizedSignedInEmail === normalizedInvitedEmail;

  return (
    <div
      style={{
        minHeight: "75vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 540,
          border: "1px solid rgba(148, 163, 184, 0.28)",
          borderRadius: 14,
          padding: 24,
          display: "flex",
          flexDirection: "column",
          gap: 18,
        }}
      >
        <div>
          <div style={{ fontSize: 12, opacity: 0.7, marginBottom: 4 }}>
            Remzik Protocol / Institutional Workspace Invitation
          </div>
          <h2 style={{ margin: 0, fontSize: 22, fontWeight: 700 }}>
            Organization Invitation
          </h2>
        </div>

        {loading ? (
          <div style={{ padding: "16px 0", opacity: 0.8 }}>
            Verifying invitation details...
          </div>
        ) : previewError || !preview ? (
          <div
            style={{
              padding: 16,
              borderRadius: 10,
              border: "1px solid rgba(220, 38, 38, 0.35)",
              display: "flex",
              gap: 10,
              alignItems: "flex-start",
            }}
          >
            <ShieldAlert size={18} color="#dc2626" style={{ flexShrink: 0 }} />
            <div>
              <div style={{ fontWeight: 600, color: "#b91c1c" }}>
                Invitation Unavailable
              </div>
              <div style={{ fontSize: 13, marginTop: 4, opacity: 0.85 }}>
                {previewError || "This invitation could not be found."}
              </div>
            </div>
          </div>
        ) : (
          <>
            {outcome && (
              <div
                style={{
                  padding: 14,
                  borderRadius: 10,
                  border:
                    outcome.type === "accepted"
                      ? "1px solid rgba(5, 150, 105, 0.4)"
                      : "1px solid rgba(148, 163, 184, 0.4)",
                  fontSize: 13,
                  fontWeight: 500,
                }}
              >
                {outcome.message}
              </div>
            )}

            <div
              style={{
                border: "1px solid rgba(148, 163, 184, 0.22)",
                borderRadius: 10,
                padding: 16,
                display: "flex",
                flexDirection: "column",
                gap: 10,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Building2 size={18} color="#059669" />
                <strong style={{ fontSize: 17 }}>
                  {preview.organizationName}
                </strong>
              </div>

              <div style={{ fontSize: 13 }}>
                <span style={{ opacity: 0.7 }}>Assigned Role: </span>
                <strong>{preview.role}</strong>
              </div>

              <div style={{ fontSize: 13 }}>
                <span style={{ opacity: 0.7 }}>Invited Email: </span>
                <strong>{preview.invitedEmail}</strong>
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  fontSize: 12,
                  opacity: 0.78,
                }}
              >
                <Clock size={14} />
                <span>
                  Status: <strong>{preview.status}</strong> · Expires:{" "}
                  {new Date(preview.expiresAt).toLocaleString()}
                </span>
              </div>
            </div>

            {!preview.isValid ? (
              <div
                style={{
                  padding: 14,
                  borderRadius: 10,
                  border: "1px solid rgba(217, 119, 6, 0.35)",
                  fontSize: 13,
                }}
              >
                This invitation is <strong>{preview.status}</strong> and can no
                longer be accepted. Ask your organization administrator to send
                a new invitation if needed.
              </div>
            ) : !currentUser ? (
              <div
                style={{ display: "flex", flexDirection: "column", gap: 12 }}
              >
                <div style={{ fontSize: 13, opacity: 0.85 }}>
                  Sign in or create a Remzik account using{" "}
                  <strong>{preview.invitedEmail}</strong> to accept this
                  invitation.
                </div>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                  <button
                    type="button"
                    onClick={handleGoToLogin}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      background: "#059669",
                      color: "#fff",
                      border: "none",
                      borderRadius: 8,
                      padding: "10px 16px",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    <LogIn size={15} />
                    Sign In to Accept
                  </button>
                  <button
                    type="button"
                    onClick={handleGoToRegister}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      background: "transparent",
                      border: "1px solid rgba(148, 163, 184, 0.45)",
                      borderRadius: 8,
                      padding: "10px 16px",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    <UserPlus size={15} />
                    Create Account
                  </button>
                </div>
              </div>
            ) : !emailMatches ? (
              <div
                style={{
                  padding: 14,
                  borderRadius: 10,
                  border: "1px solid rgba(220, 38, 38, 0.35)",
                  display: "flex",
                  flexDirection: "column",
                  gap: 10,
                }}
              >
                <div style={{ fontSize: 13, color: "#b91c1c" }}>
                  You are signed in as <strong>{currentUser.email}</strong>, but
                  this invitation was issued for{" "}
                  <strong>{preview.invitedEmail}</strong>. Please sign in with{" "}
                  <strong>{preview.invitedEmail}</strong>.
                </div>
                <div>
                  <button
                    type="button"
                    onClick={handleGoToLogin}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      background: "#059669",
                      color: "#fff",
                      border: "none",
                      borderRadius: 8,
                      padding: "8px 14px",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    Switch Account
                    <ArrowRight size={14} />
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <button
                  type="button"
                  disabled={submitting !== null}
                  onClick={handleAccept}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    background: "#059669",
                    color: "#fff",
                    border: "none",
                    borderRadius: 8,
                    padding: "10px 18px",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  <CheckCircle2 size={16} />
                  {submitting === "accept"
                    ? "Accepting..."
                    : "Accept Invitation"}
                </button>

                <button
                  type="button"
                  disabled={submitting !== null}
                  onClick={handleDecline}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    background: "transparent",
                    color: "#dc2626",
                    border: "1px solid rgba(220, 38, 38, 0.45)",
                    borderRadius: 8,
                    padding: "10px 16px",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  <XCircle size={16} />
                  {submitting === "decline" ? "Declining..." : "Decline"}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default function InvitationAcceptPage() {
  return (
    <Suspense
      fallback={<div style={{ padding: 24 }}>Loading invitation...</div>}
    >
      <InvitationAcceptContent />
    </Suspense>
  );
}
