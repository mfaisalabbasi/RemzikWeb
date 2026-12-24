"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  createOrganization,
  getMyOrganization,
  getOrganizationContext,
  getStoredOrganizationId,
  getOrganizationAuditLogs,
  inviteOrganizationMember,
  leaveOrganization,
  listOrganizationMembers,
  MyOrganizationResponse,
  OrganizationAuditLogItem,
  OrganizationMemberItem,
  OrganizationMemberStatus,
  OrganizationRole,
  resendOrganizationInvitation,
  revokeOrganizationInvitation,
  selectOrganizationContext,
  setStoredOrganizationId,
  updateOrganization,
  updateOrganizationMemberRole,
  updateOrganizationMemberStatus,
} from "@/app/integrations/api/organization";
import { useAlert } from "@/app/integrations/Alert/AlertContext";
import {
  Building2,
  UserPlus,
  Users,
  ShieldCheck,
  Clock,
  AlertCircle,
  FileText,
  Download,
  RefreshCw,
  Send,
  XCircle,
  Lock,
  CheckCircle2,
  LogOut,
} from "lucide-react";

const ROLES: OrganizationRole[] = [
  "ORG_ADMIN",
  "ORIGINATOR",
  "COMPLIANCE",
  "FINANCE",
  "VIEWER",
];

const ADMIN_MUTABLE_STATUSES: OrganizationMemberStatus[] = [
  "ACTIVE",
  "SUSPENDED",
  "REVOKED",
];

const AUDIT_READER_ROLES: OrganizationRole[] = [
  "ORG_ADMIN",
  "COMPLIANCE",
  "FINANCE",
];

const ROLE_SCOPE_NOTES: Record<OrganizationRole, string> = {
  ORG_ADMIN:
    "Full entity governance: edit company profile, invite/manage staff, assign roles, and view audit logs.",
  ORIGINATOR:
    "Asset & tranche operations: submit properties and structure investment tranches within company scope.",
  COMPLIANCE:
    "Regulatory & review governance: manage compliance documentation, review gates, and audit logs.",
  FINANCE:
    "Treasury & reporting: submit income reports, oversee financial operations, and inspect audit logs.",
  VIEWER:
    "Read-only institutional access: view workspace records without modifying data or settings.",
};

function escapeCsvField(value: unknown): string {
  const str = String(value ?? "");
  const safeStr = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safeStr.replace(/"/g, '""')}"`;
}

function getVerificationBadgeStyle(status: string): {
  bg: string;
  color: string;
  border: string;
} {
  switch (status) {
    case "VERIFIED":
      return {
        bg: "rgba(5, 150, 105, 0.12)",
        color: "#047857",
        border: "rgba(5, 150, 105, 0.35)",
      };
    case "PENDING_REVIEW":
      return {
        bg: "rgba(217, 119, 6, 0.12)",
        color: "#b45309",
        border: "rgba(217, 119, 6, 0.35)",
      };
    case "REJECTED":
    case "SUSPENDED":
      return {
        bg: "rgba(220, 38, 38, 0.12)",
        color: "#b91c1c",
        border: "rgba(220, 38, 38, 0.35)",
      };
    default:
      return {
        bg: "rgba(100, 116, 139, 0.12)",
        color: "#475569",
        border: "rgba(100, 116, 139, 0.3)",
      };
  }
}

function emitOrgContextChanged() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("remzik:org-changed"));
  }
}

function clearClientSessionAndRedirectToLogin() {
  if (typeof window === "undefined") return;
  try {
    setStoredOrganizationId(null);
    localStorage.removeItem("token");
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("user");
    sessionStorage.clear();
  } catch {
    // ignore storage errors
  }
  window.location.href = "/login";
}

export default function PartnerOrganizationPage() {
  const { showAlert } = useAlert();
  const activeRef = useRef(true);

  useEffect(() => {
    activeRef.current = true;
    return () => {
      activeRef.current = false;
    };
  }, []);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [orgData, setOrgData] = useState<MyOrganizationResponse | null>(null);
  const [canCreateOrganization, setCanCreateOrganization] = useState(false);
  const [members, setMembers] = useState<OrganizationMemberItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<OrganizationAuditLogItem[]>([]);
  const [auditForbidden, setAuditForbidden] = useState(false);
  const [auditFilter, setAuditFilter] = useState("");
  const [refreshingAudit, setRefreshingAudit] = useState(false);
  const [switchingOrg, setSwitchingOrg] = useState(false);
  const [leavingOrg, setLeavingOrg] = useState(false);
  const [busyMemberId, setBusyMemberId] = useState<string | null>(null);

  const [orgForm, setOrgForm] = useState({
    legalName: "",
    tradingName: "",
    jurisdiction: "SA",
    defaultCurrency: "SAR",
    registrationNumber: "",
    taxIdentifier: "",
    registeredAddress: "",
  });
  const [savingOrg, setSavingOrg] = useState(false);

  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<OrganizationRole>("ORIGINATOR");
  const [inviting, setInviting] = useState(false);

  const canViewAuditLogs = useMemo(() => {
    const role = orgData?.currentRole;
    return Boolean(role && AUDIT_READER_ROLES.includes(role));
  }, [orgData?.currentRole]);

  const loadAuditTrail = useCallback(async (showSpinner = false) => {
    if (showSpinner && activeRef.current) setRefreshingAudit(true);
    if (activeRef.current) setAuditForbidden(false);
    try {
      const logs = await getOrganizationAuditLogs(100);
      if (!activeRef.current) return;
      setAuditLogs(Array.isArray(logs) ? logs : []);
    } catch (err: any) {
      if (!activeRef.current) return;
      setAuditLogs([]);
      if (err?.response?.status === 403) {
        setAuditForbidden(true);
      }
    } finally {
      if (showSpinner && activeRef.current) setRefreshingAudit(false);
    }
  }, []);

  const loadOrganization = useCallback(
    async (opts?: { silent?: boolean }) => {
      if (!opts?.silent && activeRef.current) {
        setLoading(true);
      }
      if (activeRef.current) {
        setLoadError(null);
        setAuditForbidden(false);
      }
      try {
        const [me, context] = await Promise.all([
          getMyOrganization(),
          getOrganizationContext().catch(() => null),
        ]);
        if (!activeRef.current) return;

        setOrgData(me);
        setCanCreateOrganization(
          Boolean((context as any)?.canCreateOrganization),
        );

        if (me?.organization) {
          setStoredOrganizationId(me.organization.id);
          setOrgForm({
            legalName: me.organization.legalName || "",
            tradingName: me.organization.tradingName || "",
            jurisdiction: me.organization.jurisdiction || "SA",
            defaultCurrency: me.organization.defaultCurrency || "SAR",
            registrationNumber: me.organization.registrationNumber || "",
            taxIdentifier: me.organization.taxIdentifier || "",
            registeredAddress: me.organization.registeredAddress || "",
          });

          const [memberList] = await Promise.all([
            listOrganizationMembers().catch(() => []),
            me.currentRole && AUDIT_READER_ROLES.includes(me.currentRole)
              ? loadAuditTrail(false)
              : Promise.resolve(),
          ]);
          if (!activeRef.current) return;
          setMembers(Array.isArray(memberList) ? memberList : []);
        } else {
          setStoredOrganizationId(null);
          setOrgForm({
            legalName: "",
            tradingName: "",
            jurisdiction: "SA",
            defaultCurrency: "SAR",
            registrationNumber: "",
            taxIdentifier: "",
            registeredAddress: "",
          });
          setMembers([]);
          setAuditLogs([]);
        }
      } catch (err: any) {
        if (!activeRef.current) return;
        if (err?.response?.status === 401 || err?.response?.status === 403) {
          clearClientSessionAndRedirectToLogin();
          return;
        }
        const message =
          err?.response?.data?.message ||
          "Unable to load organization workspace.";
        setLoadError(message);
        showAlert("error", message);
      } finally {
        if (!opts?.silent && activeRef.current) {
          setLoading(false);
        }
      }
    },
    [loadAuditTrail, showAlert],
  );

  useEffect(() => {
    void loadOrganization();
  }, [loadOrganization]);

  const isOrgAdmin = orgData?.currentRole === "ORG_ADMIN";
  const hasOrg = Boolean(orgData?.organization);
  const availableOrgs = orgData?.organizations ?? [];
  const selectedOrgId =
    getStoredOrganizationId() || orgData?.organization?.id || "";

  const memberStats = useMemo(() => {
    return members.reduce(
      (acc, m) => {
        if (m.status === "ACTIVE") acc.active += 1;
        else if (m.status === "INVITED") acc.invited += 1;
        else if (m.status === "SUSPENDED" || m.status === "REVOKED")
          acc.restricted += 1;
        return acc;
      },
      { active: 0, invited: 0, restricted: 0 },
    );
  }, [members]);

  const filteredAuditLogs = useMemo(() => {
    const query = auditFilter.trim().toLowerCase();
    if (!query) return auditLogs;
    return auditLogs.filter((entry) => {
      const metaText = entry.metadata ? JSON.stringify(entry.metadata) : "";
      return (
        entry.action.toLowerCase().includes(query) ||
        entry.entityType.toLowerCase().includes(query) ||
        (entry.entityId || "").toLowerCase().includes(query) ||
        (entry.actorOrgRole || "").toLowerCase().includes(query) ||
        entry.actorUserId.toLowerCase().includes(query) ||
        metaText.toLowerCase().includes(query)
      );
    });
  }, [auditFilter, auditLogs]);

  const handleSwitchOrganization = async (nextOrgId: string) => {
    if (!nextOrgId || nextOrgId === selectedOrgId || switchingOrg) return;
    setSwitchingOrg(true);
    setStoredOrganizationId(nextOrgId);
    try {
      await selectOrganizationContext(nextOrgId);
      if (!activeRef.current) return;
      showAlert("success", "Switched active organization context.");
      await loadOrganization({ silent: true });
      if (!activeRef.current) return;
      emitOrgContextChanged();
    } catch (err: any) {
      if (activeRef.current) {
        showAlert(
          "error",
          err?.response?.data?.message || "Unable to switch organization.",
        );
      }
    } finally {
      if (activeRef.current) setSwitchingOrg(false);
    }
  };

  const handleLeaveOrganization = async () => {
    if (!orgData?.organization || leavingOrg) return;
    const confirmed = window.confirm(
      `Leave "${orgData.organization.legalName}"? Your ${orgData.currentRole} membership in this organization will end.`,
    );
    if (!confirmed) return;

    setLeavingOrg(true);
    try {
      const result = await leaveOrganization();
      if (!activeRef.current) return;
      setStoredOrganizationId(result?.nextOrganizationId ?? null);

      if ((result as any)?.accountDeactivated) {
        showAlert(
          "success",
          "You have left the organization. Your employee workspace access has been closed.",
        );
        clearClientSessionAndRedirectToLogin();
        return;
      }

      showAlert(
        "success",
        result?.nextOrganizationId
          ? "Left organization and switched to your remaining active organization."
          : "Left organization. Your active organization context has been cleared.",
      );
      await loadOrganization({ silent: true });
      if (!activeRef.current) return;
      emitOrgContextChanged();
    } catch (err: any) {
      if (activeRef.current) {
        showAlert(
          "error",
          err?.response?.data?.message || "Unable to leave organization.",
        );
      }
    } finally {
      if (activeRef.current) setLeavingOrg(false);
    }
  };

  const handleExportAuditCsv = () => {
    if (!filteredAuditLogs.length) {
      showAlert("error", "No audit records available to export.");
      return;
    }

    const headers = [
      "Timestamp",
      "Action",
      "Entity Type",
      "Entity ID",
      "Actor User ID",
      "Actor Role",
      "Metadata",
    ];
    const rows = filteredAuditLogs.map((row) => [
      escapeCsvField(row.createdAt),
      escapeCsvField(row.action),
      escapeCsvField(row.entityType),
      escapeCsvField(row.entityId ?? ""),
      escapeCsvField(row.actorUserId),
      escapeCsvField(row.actorOrgRole ?? ""),
      escapeCsvField(row.metadata ? JSON.stringify(row.metadata) : ""),
    ]);

    const csvContent = [
      headers.join(","),
      ...rows.map((r) => r.join(",")),
    ].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const orgSlug = (orgData?.organization?.legalName || "organization")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    link.href = url;
    link.download = `${orgSlug}-audit-trail.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleSaveOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingOrg) return;
    if (!hasOrg && !canCreateOrganization) {
      showAlert(
        "error",
        "Only registered partners can create a new organization.",
      );
      return;
    }
    if (hasOrg && !isOrgAdmin) {
      showAlert("error", "Only ORG_ADMIN can update organization details.");
      return;
    }

    const legalName = orgForm.legalName.trim();
    if (!legalName) {
      showAlert("error", "Legal entity name is required.");
      return;
    }

    setSavingOrg(true);
    try {
      const payload = {
        legalName,
        tradingName: orgForm.tradingName.trim() || undefined,
        jurisdiction: orgForm.jurisdiction.trim().toUpperCase() || "SA",
        defaultCurrency: orgForm.defaultCurrency.trim().toUpperCase() || "SAR",
        registrationNumber: orgForm.registrationNumber.trim() || undefined,
        taxIdentifier: orgForm.taxIdentifier.trim() || undefined,
        registeredAddress: orgForm.registeredAddress.trim() || undefined,
      };

      if (!hasOrg) {
        const created = await createOrganization(payload);
        if (!activeRef.current) return;
        const createdId =
          (created as any)?.organization?.id || (created as any)?.id;
        if (createdId) {
          setStoredOrganizationId(createdId);
        }
        showAlert("success", "Institutional organization created.");
      } else {
        await updateOrganization(payload);
        if (!activeRef.current) return;
        showAlert("success", "Organization details updated.");
      }

      await loadOrganization({ silent: true });
      if (!activeRef.current) return;
      emitOrgContextChanged();
    } catch (err: any) {
      if (activeRef.current) {
        showAlert(
          "error",
          err?.response?.data?.message || "Failed to save organization.",
        );
      }
    } finally {
      if (activeRef.current) setSavingOrg(false);
    }
  };

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (inviting || !isOrgAdmin) return;

    const cleanEmail = inviteEmail.trim().toLowerCase();
    if (!cleanEmail) {
      showAlert("error", "Please enter a valid employee email address.");
      return;
    }

    setInviting(true);
    try {
      await inviteOrganizationMember({
        email: cleanEmail,
        role: inviteRole,
      });
      if (!activeRef.current) return;
      setInviteEmail("");
      showAlert("success", `Invitation sent to ${cleanEmail}.`);
      await loadOrganization({ silent: true });
    } catch (err: any) {
      if (activeRef.current) {
        showAlert(
          "error",
          err?.response?.data?.message || "Failed to invite team member.",
        );
      }
    } finally {
      if (activeRef.current) setInviting(false);
    }
  };

  const handleResendInvite = async (member: OrganizationMemberItem) => {
    if (!member.pendingInvitationId || busyMemberId || !isOrgAdmin) return;
    setBusyMemberId(member.id);
    try {
      await resendOrganizationInvitation(member.pendingInvitationId);
      if (!activeRef.current) return;
      showAlert("success", `Invitation resent to ${member.email}.`);
      await loadOrganization({ silent: true });
    } catch (err: any) {
      if (activeRef.current) {
        showAlert(
          "error",
          err?.response?.data?.message || "Unable to resend invitation.",
        );
      }
    } finally {
      if (activeRef.current) setBusyMemberId(null);
    }
  };

  const handleRevokeInvite = async (member: OrganizationMemberItem) => {
    if (!member.pendingInvitationId || busyMemberId || !isOrgAdmin) return;
    setBusyMemberId(member.id);
    try {
      await revokeOrganizationInvitation(member.pendingInvitationId);
      if (!activeRef.current) return;
      showAlert("success", `Invitation revoked for ${member.email}.`);
      await loadOrganization({ silent: true });
    } catch (err: any) {
      if (activeRef.current) {
        showAlert(
          "error",
          err?.response?.data?.message || "Unable to revoke invitation.",
        );
      }
    } finally {
      if (activeRef.current) setBusyMemberId(null);
    }
  };

  const handleRoleChange = async (memberId: string, role: OrganizationRole) => {
    if (busyMemberId || !isOrgAdmin) return;
    setBusyMemberId(memberId);
    try {
      await updateOrganizationMemberRole(memberId, role);
      if (!activeRef.current) return;
      showAlert("success", "Member role updated.");
      await loadOrganization({ silent: true });
    } catch (err: any) {
      if (activeRef.current) {
        showAlert(
          "error",
          err?.response?.data?.message || "Unable to update member role.",
        );
      }
    } finally {
      if (activeRef.current) setBusyMemberId(null);
    }
  };

  const handleStatusChange = async (
    memberId: string,
    status: OrganizationMemberStatus,
  ) => {
    if (busyMemberId || !isOrgAdmin) return;
    setBusyMemberId(memberId);
    try {
      await updateOrganizationMemberStatus(memberId, status);
      if (!activeRef.current) return;
      showAlert("success", "Member status updated.");
      await loadOrganization({ silent: true });
    } catch (err: any) {
      if (activeRef.current) {
        showAlert(
          "error",
          err?.response?.data?.message || "Unable to update member status.",
        );
      }
    } finally {
      if (activeRef.current) setBusyMemberId(null);
    }
  };

  if (loading) {
    return (
      <div style={{ padding: 24 }}>
        <span>Synchronizing Institutional Organization Workspace...</span>
      </div>
    );
  }

  if (loadError && !hasOrg) {
    return (
      <div
        style={{
          margin: 24,
          padding: 20,
          border: "1px solid rgba(220, 38, 38, 0.35)",
          borderRadius: 12,
        }}
      >
        <h3 style={{ margin: "0 0 8px", color: "#b91c1c" }}>
          Workspace Unavailable
        </h3>
        <p style={{ margin: "0 0 12px" }}>{loadError}</p>
        <button
          type="button"
          onClick={() => void loadOrganization()}
          style={{
            background: "#059669",
            color: "#fff",
            border: "none",
            borderRadius: 8,
            padding: "8px 14px",
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          Retry
        </button>
      </div>
    );
  }

  if (!hasOrg && !canCreateOrganization) {
    return (
      <div
        style={{
          margin: 24,
          padding: 24,
          border: "1px solid rgba(220, 38, 38, 0.35)",
          background: "rgba(220, 38, 38, 0.06)",
          borderRadius: 12,
          maxWidth: 640,
        }}
      >
        <h3 style={{ margin: "0 0 8px", color: "#b91c1c" }}>
          No Active Organization Access
        </h3>
        <p style={{ margin: "0 0 16px", fontSize: 14, lineHeight: 1.55 }}>
          You do not have an active organization membership or registered
          partner entity. If your membership was revoked or you left your
          organization, please sign out or accept a new team invitation to
          continue.
        </p>
        <button
          type="button"
          onClick={clearClientSessionAndRedirectToLogin}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            background: "#dc2626",
            color: "#fff",
            border: "none",
            borderRadius: 8,
            padding: "9px 16px",
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          <LogOut size={15} />
          Sign Out
        </button>
      </div>
    );
  }

  const verificationStatus =
    orgData?.organization?.verificationStatus || "UNVERIFIED";
  const verificationStyle = getVerificationBadgeStyle(verificationStatus);

  return (
    <div
      style={{ padding: 24, display: "flex", flexDirection: "column", gap: 24 }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: 16,
          flexWrap: "wrap",
        }}
      >
        <div>
          <div style={{ fontSize: 12, opacity: 0.7, marginBottom: 4 }}>
            Remzic Protocol / Institutional Partner Workspace
          </div>
          <h2 style={{ margin: 0, fontSize: 24, fontWeight: 700 }}>
            Organization &amp;{" "}
            <span style={{ color: "#059669" }}>Access Governance</span>
          </h2>
          <p style={{ margin: "6px 0 0", opacity: 0.8, maxWidth: 720 }}>
            Manage legal entity registration, role-based access control,
            employee invitations, and institutional audit logs.
          </p>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "flex-end",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          {availableOrgs.length > 1 && (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 4,
                minWidth: 220,
              }}
            >
              <label style={{ fontSize: 12, opacity: 0.75 }}>
                Active Organization Context
              </label>
              <select
                value={selectedOrgId}
                disabled={switchingOrg}
                onChange={(e) => void handleSwitchOrganization(e.target.value)}
                style={{ padding: "8px 10px", borderRadius: 8 }}
              >
                {availableOrgs.map((item) => (
                  <option key={item.organizationId} value={item.organizationId}>
                    {item.organizationName} ({item.role})
                  </option>
                ))}
              </select>
            </div>
          )}

          {hasOrg && (
            <button
              type="button"
              disabled={leavingOrg}
              onClick={() => void handleLeaveOrganization()}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 14px",
                borderRadius: 8,
                border: "1px solid rgba(220, 38, 38, 0.45)",
                background: "rgba(220, 38, 38, 0.08)",
                color: "#dc2626",
                fontSize: 13,
                fontWeight: 600,
                cursor: leavingOrg ? "not-allowed" : "pointer",
              }}
            >
              <LogOut size={15} />
              {leavingOrg ? "Leaving..." : "Leave Organization"}
            </button>
          )}
        </div>
      </div>

      {!hasOrg && canCreateOrganization && (
        <div
          style={{
            border: "1px solid rgba(5, 150, 105, 0.35)",
            background: "rgba(5, 150, 105, 0.06)",
            borderRadius: 12,
            padding: 16,
            display: "flex",
            flexDirection: "column",
            gap: 6,
          }}
        >
          <div style={{ fontWeight: 700, fontSize: 15, color: "#047857" }}>
            Complete Organization Setup to Unlock Full Partner Workspace
          </div>
          <p
            style={{
              margin: 0,
              fontSize: 13,
              opacity: 0.88,
              lineHeight: 1.5,
            }}
          >
            Register your institutional entity below to establish your{" "}
            <strong>ORG_ADMIN</strong> workspace and collaborate with your team.
            Partner approval and wallet whitelisting govern regulated on-chain
            execution.
          </p>
        </div>
      )}

      {hasOrg && verificationStatus !== "VERIFIED" && (
        <div
          style={{
            border: `1px solid ${verificationStyle.border}`,
            background: verificationStyle.bg,
            borderRadius: 12,
            padding: 16,
            display: "flex",
            flexDirection: "column",
            gap: 6,
          }}
        >
          <div
            style={{
              fontWeight: 700,
              fontSize: 15,
              color: verificationStyle.color,
            }}
          >
            Entity Verification Status: {verificationStatus}
          </div>
          <p
            style={{
              margin: 0,
              fontSize: 13,
              opacity: 0.9,
              lineHeight: 1.5,
            }}
          >
            {verificationStatus === "REJECTED" ||
            verificationStatus === "SUSPENDED"
              ? "Your linked entity verification is currently marked as restricted. Keep your legal name, commercial registration, tax identifier, and registered address up to date and coordinate with platform administration."
              : "Your organization workspace is active for team collaboration. Once your partner profile is approved and wallet whitelisted by administration, this entity record automatically updates to VERIFIED."}
          </p>
        </div>
      )}

      {hasOrg && orgData?.currentRole && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: 12,
          }}
        >
          <div
            style={{
              border: "1px solid rgba(148, 163, 184, 0.25)",
              borderRadius: 10,
              padding: 14,
            }}
          >
            <div style={{ fontSize: 12, opacity: 0.7 }}>Your Active Role</div>
            <div style={{ fontSize: 16, fontWeight: 700, marginTop: 4 }}>
              {orgData.currentRole}
            </div>
            <div style={{ fontSize: 12, opacity: 0.75, marginTop: 4 }}>
              {ROLE_SCOPE_NOTES[orgData.currentRole]}
            </div>
          </div>

          <div
            style={{
              border: "1px solid rgba(148, 163, 184, 0.25)",
              borderRadius: 10,
              padding: 14,
            }}
          >
            <div style={{ fontSize: 12, opacity: 0.7 }}>
              Entity Verification Status
            </div>
            <div style={{ marginTop: 6 }}>
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "4px 10px",
                  borderRadius: 999,
                  fontSize: 12,
                  fontWeight: 700,
                  background: verificationStyle.bg,
                  color: verificationStyle.color,
                  border: `1px solid ${verificationStyle.border}`,
                }}
              >
                <CheckCircle2 size={13} />
                {orgData.organization.verificationStatus}
              </span>
            </div>
            <div style={{ fontSize: 11, opacity: 0.65, marginTop: 8 }}>
              Entity ID: {orgData.organization.id}
            </div>
          </div>

          <div
            style={{
              border: "1px solid rgba(148, 163, 184, 0.25)",
              borderRadius: 10,
              padding: 14,
            }}
          >
            <div style={{ fontSize: 12, opacity: 0.7 }}>Team Roster</div>
            <div style={{ fontSize: 16, fontWeight: 700, marginTop: 4 }}>
              {memberStats.active} Active · {memberStats.invited} Pending Invite
            </div>
            <div style={{ fontSize: 12, opacity: 0.75, marginTop: 4 }}>
              {memberStats.restricted} Suspended / Revoked
            </div>
          </div>
        </div>
      )}

      {(hasOrg || canCreateOrganization) && (
        <section
          style={{
            border: "1px solid rgba(148, 163, 184, 0.25)",
            borderRadius: 12,
            padding: 20,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 16,
              flexWrap: "wrap",
              gap: 12,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Building2 size={18} color="#059669" />
              <h3 style={{ margin: 0 }}>
                {hasOrg
                  ? "Institutional Entity Profile"
                  : "Register Organization"}
              </h3>
            </div>

            {hasOrg && !isOrgAdmin && (
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                  fontSize: 12,
                  opacity: 0.75,
                }}
              >
                <Lock size={13} />
                Read-only profile (ORG_ADMIN required to edit)
              </span>
            )}
          </div>

          <form
            onSubmit={(e) => void handleSaveOrg(e)}
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
              gap: 14,
            }}
          >
            <div>
              <label
                style={{ display: "block", fontSize: 13, marginBottom: 4 }}
              >
                Legal Entity Name *
              </label>
              <input
                type="text"
                value={orgForm.legalName}
                disabled={hasOrg && !isOrgAdmin}
                onChange={(e) =>
                  setOrgForm((p) => ({ ...p, legalName: e.target.value }))
                }
                placeholder="e.g., ABC Properties LLC"
                style={{ width: "100%", padding: "8px 10px", borderRadius: 8 }}
              />
            </div>

            <div>
              <label
                style={{ display: "block", fontSize: 13, marginBottom: 4 }}
              >
                Trading Name
              </label>
              <input
                type="text"
                value={orgForm.tradingName}
                disabled={hasOrg && !isOrgAdmin}
                onChange={(e) =>
                  setOrgForm((p) => ({ ...p, tradingName: e.target.value }))
                }
                placeholder="Optional trading name"
                style={{ width: "100%", padding: "8px 10px", borderRadius: 8 }}
              />
            </div>

            <div>
              <label
                style={{ display: "block", fontSize: 13, marginBottom: 4 }}
              >
                Jurisdiction Code
              </label>
              <input
                type="text"
                value={orgForm.jurisdiction}
                disabled={hasOrg && !isOrgAdmin}
                onChange={(e) =>
                  setOrgForm((p) => ({ ...p, jurisdiction: e.target.value }))
                }
                placeholder="SA, AE, UK..."
                style={{ width: "100%", padding: "8px 10px", borderRadius: 8 }}
              />
            </div>

            <div>
              <label
                style={{ display: "block", fontSize: 13, marginBottom: 4 }}
              >
                Default Settlement Currency
              </label>
              <input
                type="text"
                value={orgForm.defaultCurrency}
                disabled={hasOrg && !isOrgAdmin}
                onChange={(e) =>
                  setOrgForm((p) => ({
                    ...p,
                    defaultCurrency: e.target.value,
                  }))
                }
                placeholder="SAR, USD, AED..."
                style={{ width: "100%", padding: "8px 10px", borderRadius: 8 }}
              />
            </div>

            <div>
              <label
                style={{ display: "block", fontSize: 13, marginBottom: 4 }}
              >
                Commercial Registration / License No.
              </label>
              <input
                type="text"
                value={orgForm.registrationNumber}
                disabled={hasOrg && !isOrgAdmin}
                onChange={(e) =>
                  setOrgForm((p) => ({
                    ...p,
                    registrationNumber: e.target.value,
                  }))
                }
                placeholder="CR / entity registration number"
                style={{ width: "100%", padding: "8px 10px", borderRadius: 8 }}
              />
            </div>

            <div>
              <label
                style={{ display: "block", fontSize: 13, marginBottom: 4 }}
              >
                Tax / VAT Identifier
              </label>
              <input
                type="text"
                value={orgForm.taxIdentifier}
                disabled={hasOrg && !isOrgAdmin}
                onChange={(e) =>
                  setOrgForm((p) => ({ ...p, taxIdentifier: e.target.value }))
                }
                placeholder="Tax / VAT ID"
                style={{ width: "100%", padding: "8px 10px", borderRadius: 8 }}
              />
            </div>

            <div style={{ gridColumn: "1 / -1" }}>
              <label
                style={{ display: "block", fontSize: 13, marginBottom: 4 }}
              >
                Registered Business Address
              </label>
              <input
                type="text"
                value={orgForm.registeredAddress}
                disabled={hasOrg && !isOrgAdmin}
                onChange={(e) =>
                  setOrgForm((p) => ({
                    ...p,
                    registeredAddress: e.target.value,
                  }))
                }
                placeholder="Official registered address"
                style={{ width: "100%", padding: "8px 10px", borderRadius: 8 }}
              />
            </div>

            {(!hasOrg || isOrgAdmin) && (
              <div style={{ gridColumn: "1 / -1", marginTop: 4 }}>
                <button
                  type="submit"
                  disabled={savingOrg}
                  style={{
                    background: "#059669",
                    color: "#fff",
                    border: "none",
                    borderRadius: 8,
                    padding: "10px 18px",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  {savingOrg
                    ? "Saving..."
                    : hasOrg
                      ? "Save Organization Details"
                      : "Create Organization"}
                </button>
              </div>
            )}
          </form>
        </section>
      )}

      {hasOrg && (
        <section
          style={{
            border: "1px solid rgba(148, 163, 184, 0.25)",
            borderRadius: 12,
            padding: 20,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 8,
              marginBottom: 16,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Users size={18} color="#059669" />
              <h3 style={{ margin: 0 }}>Team Members &amp; Invitations</h3>
            </div>
            <span style={{ fontSize: 12, opacity: 0.72 }}>
              Invited employees must explicitly accept their email invitation to
              become ACTIVE.
            </span>
          </div>

          {isOrgAdmin && (
            <form
              onSubmit={(e) => void handleInvite(e)}
              style={{
                display: "flex",
                gap: 10,
                flexWrap: "wrap",
                marginBottom: 20,
              }}
            >
              <input
                type="email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="colleague@institution.com"
                style={{
                  flex: "1 1 240px",
                  padding: "8px 12px",
                  borderRadius: 8,
                }}
              />
              <select
                value={inviteRole}
                onChange={(e) =>
                  setInviteRole(e.target.value as OrganizationRole)
                }
                style={{ padding: "8px 12px", borderRadius: 8 }}
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                disabled={inviting}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  background: "#059669",
                  color: "#fff",
                  border: "none",
                  borderRadius: 8,
                  padding: "8px 16px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                <UserPlus size={15} />
                {inviting ? "Sending Invite..." : "Invite Employee"}
              </button>
            </form>
          )}

          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr
                  style={{
                    textAlign: "left",
                    borderBottom: "1px solid #e2e8f0",
                  }}
                >
                  <th style={{ padding: "10px 8px" }}>Employee</th>
                  <th style={{ padding: "10px 8px" }}>Role</th>
                  <th style={{ padding: "10px 8px" }}>Status</th>
                  {isOrgAdmin && (
                    <th style={{ padding: "10px 8px" }}>Actions</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {members.length === 0 ? (
                  <tr>
                    <td
                      colSpan={isOrgAdmin ? 4 : 3}
                      style={{
                        padding: "16px 8px",
                        textAlign: "center",
                        opacity: 0.7,
                      }}
                    >
                      No organization members found.
                    </td>
                  </tr>
                ) : (
                  members.map((m) => {
                    const isBusy = busyMemberId === m.id;
                    const isInvited = m.status === "INVITED";

                    return (
                      <tr
                        key={m.id}
                        style={{ borderBottom: "1px solid #f1f5f9" }}
                      >
                        <td style={{ padding: "10px 8px" }}>
                          <div style={{ fontWeight: 600 }}>
                            {m.name || m.email}
                          </div>
                          {m.name && (
                            <div style={{ fontSize: 12, opacity: 0.7 }}>
                              {m.email}
                            </div>
                          )}
                          {isInvited && m.invitationExpiresAt && (
                            <div style={{ fontSize: 11, opacity: 0.65 }}>
                              Invite expires:{" "}
                              {new Date(m.invitationExpiresAt).toLocaleString()}
                            </div>
                          )}
                        </td>

                        <td style={{ padding: "10px 8px" }}>
                          {isOrgAdmin ? (
                            <select
                              value={m.role}
                              disabled={isBusy}
                              onChange={(e) =>
                                void handleRoleChange(
                                  m.id,
                                  e.target.value as OrganizationRole,
                                )
                              }
                              style={{ padding: "6px 8px", borderRadius: 6 }}
                            >
                              {ROLES.map((r) => (
                                <option key={r} value={r}>
                                  {r}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span>{m.role}</span>
                          )}
                        </td>

                        <td style={{ padding: "10px 8px" }}>
                          {isOrgAdmin && !isInvited ? (
                            <select
                              value={m.status}
                              disabled={isBusy}
                              onChange={(e) =>
                                void handleStatusChange(
                                  m.id,
                                  e.target.value as OrganizationMemberStatus,
                                )
                              }
                              style={{ padding: "6px 8px", borderRadius: 6 }}
                            >
                              {ADMIN_MUTABLE_STATUSES.map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 4,
                              }}
                            >
                              {m.status === "ACTIVE" ? (
                                <ShieldCheck size={14} color="#059669" />
                              ) : m.status === "INVITED" ? (
                                <Clock size={14} color="#d97706" />
                              ) : (
                                <AlertCircle size={14} color="#dc2626" />
                              )}
                              {m.status}
                            </span>
                          )}
                        </td>

                        {isOrgAdmin && (
                          <td style={{ padding: "10px 8px" }}>
                            {isInvited && m.pendingInvitationId ? (
                              <div
                                style={{
                                  display: "flex",
                                  gap: 8,
                                  flexWrap: "wrap",
                                }}
                              >
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => void handleResendInvite(m)}
                                  style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: 4,
                                    padding: "5px 10px",
                                    borderRadius: 6,
                                    border: "1px solid rgba(5, 150, 105, 0.4)",
                                    background: "transparent",
                                    color: "#059669",
                                    fontSize: 12,
                                    fontWeight: 600,
                                    cursor: "pointer",
                                  }}
                                >
                                  <Send size={12} />
                                  Resend
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => void handleRevokeInvite(m)}
                                  style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: 4,
                                    padding: "5px 10px",
                                    borderRadius: 6,
                                    border: "1px solid rgba(220, 38, 38, 0.4)",
                                    background: "transparent",
                                    color: "#dc2626",
                                    fontSize: 12,
                                    fontWeight: 600,
                                    cursor: "pointer",
                                  }}
                                >
                                  <XCircle size={12} />
                                  Revoke
                                </button>
                              </div>
                            ) : (
                              <span style={{ fontSize: 12, opacity: 0.55 }}>
                                —
                              </span>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {hasOrg && canViewAuditLogs && (
        <section
          style={{
            border: "1px solid rgba(148, 163, 184, 0.25)",
            borderRadius: 12,
            padding: 20,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 12,
              flexWrap: "wrap",
              marginBottom: 16,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <FileText size={18} color="#059669" />
              <h3 style={{ margin: 0 }}>Institutional Audit Trail</h3>
            </div>

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <input
                type="text"
                value={auditFilter}
                onChange={(e) => setAuditFilter(e.target.value)}
                placeholder="Filter by action, entity, or role..."
                style={{ padding: "7px 12px", borderRadius: 8, minWidth: 220 }}
              />
              <button
                type="button"
                onClick={() => void loadAuditTrail(true)}
                disabled={refreshingAudit}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "7px 12px",
                  borderRadius: 8,
                  border: "1px solid rgba(148, 163, 184, 0.4)",
                  background: "transparent",
                  cursor: "pointer",
                }}
              >
                <RefreshCw size={14} />
                {refreshingAudit ? "Refreshing..." : "Refresh"}
              </button>
              <button
                type="button"
                onClick={handleExportAuditCsv}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "7px 12px",
                  borderRadius: 8,
                  border: "none",
                  background: "#059669",
                  color: "#fff",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                <Download size={14} />
                Export CSV
              </button>
            </div>
          </div>

          {auditForbidden ? (
            <p style={{ margin: 0, fontSize: 13, opacity: 0.75 }}>
              Audit log access is restricted for your current role.
            </p>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr
                    style={{
                      textAlign: "left",
                      borderBottom: "1px solid #e2e8f0",
                    }}
                  >
                    <th style={{ padding: "10px 8px" }}>When</th>
                    <th style={{ padding: "10px 8px" }}>Action</th>
                    <th style={{ padding: "10px 8px" }}>Entity</th>
                    <th style={{ padding: "10px 8px" }}>Actor / Role</th>
                    <th style={{ padding: "10px 8px" }}>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAuditLogs.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        style={{
                          padding: "16px 8px",
                          textAlign: "center",
                          opacity: 0.7,
                        }}
                      >
                        No matching audit events recorded yet.
                      </td>
                    </tr>
                  ) : (
                    filteredAuditLogs.map((log) => (
                      <tr
                        key={log.id}
                        style={{ borderBottom: "1px solid #f1f5f9" }}
                      >
                        <td style={{ padding: "10px 8px", fontSize: 12 }}>
                          {new Date(log.createdAt).toLocaleString()}
                        </td>
                        <td
                          style={{
                            padding: "10px 8px",
                            fontWeight: 600,
                            fontSize: 13,
                          }}
                        >
                          {log.action}
                        </td>
                        <td style={{ padding: "10px 8px", fontSize: 13 }}>
                          <div>{log.entityType}</div>
                          {log.entityId && (
                            <div style={{ fontSize: 11, opacity: 0.7 }}>
                              {log.entityId}
                            </div>
                          )}
                        </td>
                        <td style={{ padding: "10px 8px", fontSize: 12 }}>
                          <div>{log.actorOrgRole || "MEMBER"}</div>
                          <div style={{ opacity: 0.7 }}>{log.actorUserId}</div>
                        </td>
                        <td style={{ padding: "10px 8px", fontSize: 12 }}>
                          {log.metadata ? (
                            <code style={{ wordBreak: "break-word" }}>
                              {JSON.stringify(log.metadata)}
                            </code>
                          ) : (
                            <span>—</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
