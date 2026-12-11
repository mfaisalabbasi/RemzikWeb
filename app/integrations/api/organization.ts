import api from "../lib/axios";

export type OrganizationRole =
  | "ORG_ADMIN"
  | "ORIGINATOR"
  | "COMPLIANCE"
  | "FINANCE"
  | "VIEWER";

export type OrganizationMemberStatus =
  | "INVITED"
  | "ACTIVE"
  | "SUSPENDED"
  | "REVOKED";

export type OrganizationVerificationStatus =
  | "UNVERIFIED"
  | "PENDING_REVIEW"
  | "VERIFIED"
  | "REJECTED"
  | "SUSPENDED";

export interface OrganizationEntity {
  id: string;
  legalName: string;
  tradingName?: string | null;
  jurisdiction: string;
  defaultCurrency: string;
  registrationNumber?: string | null;
  taxIdentifier?: string | null;
  registeredAddress?: string | null;
  verificationStatus: OrganizationVerificationStatus | string;
}

export interface OrganizationSummary {
  organizationId: string;
  organizationName: string;
  role: OrganizationRole;
  status: OrganizationMemberStatus;
}

export interface OrganizationContextResponse {
  user: {
    id: string;
    email: string;
    platformRole: string | null;
  };
  hasPartnerProfile: boolean;
  canCreateOrganization: boolean;
  activeOrganizationId: string | null;
  organizations: OrganizationSummary[];
}

export interface MyOrganizationResponse {
  organization: OrganizationEntity;
  currentRole: OrganizationRole;
  currentMemberId: string;
  organizations?: OrganizationSummary[];
}

export interface OrganizationMemberItem {
  id: string;
  organizationId: string;
  userId?: string | null;
  email: string;
  name?: string | null;
  role: OrganizationRole;
  status: OrganizationMemberStatus;
  joinedAt?: string | null;
  createdAt: string;
  pendingInvitationId?: string | null;
  invitationExpiresAt?: string | null;
}

export interface OrganizationAuditLogItem {
  id: string;
  organizationId: string;
  actorUserId: string;
  actorOrgRole: OrganizationRole | null;
  action: string;
  entityType: string;
  entityId: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

export interface InvitationPreviewResponse {
  id: string;
  organizationId: string;
  organizationName: string;
  jurisdiction?: string | null;
  invitedEmail: string;
  role: OrganizationRole;
  status: "PENDING" | "ACCEPTED" | "DECLINED" | "REVOKED" | "EXPIRED" | string;
  expiresAt: string;
  isValid: boolean;
}

export interface AcceptInvitationResponse {
  organizationId: string;
  organizationName?: string;
  membershipId: string;
  role: OrganizationRole;
  status: OrganizationMemberStatus;
}

export interface LeaveOrganizationResponse {
  leftOrganizationId: string;
  status: OrganizationMemberStatus | string;
  accountDeactivated?: boolean;
  nextOrganizationId: string | null;
  nextRole: OrganizationRole | null;
}

const ACTIVE_ORG_STORAGE_KEY = "remzik_active_org_id";

function orgHeaders(overrideOrgId?: string | null): Record<string, string> {
  if (typeof window === "undefined") return {};
  const selectedId =
    overrideOrgId ?? window.localStorage.getItem(ACTIVE_ORG_STORAGE_KEY);
  return selectedId ? { "x-organization-id": selectedId } : {};
}

export function getOrgHeaders(
  overrideOrgId?: string | null,
): Record<string, string> {
  return orgHeaders(overrideOrgId);
}

export function getStoredOrganizationId(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(ACTIVE_ORG_STORAGE_KEY);
}

export function setStoredOrganizationId(organizationId: string | null): void {
  if (typeof window === "undefined") return;
  if (organizationId) {
    window.localStorage.setItem(ACTIVE_ORG_STORAGE_KEY, organizationId);
  } else {
    window.localStorage.removeItem(ACTIVE_ORG_STORAGE_KEY);
  }
}

export async function getOrganizationContext(): Promise<OrganizationContextResponse> {
  const res = await api.get("/partners/organization/context", {
    headers: orgHeaders(),
  });
  return res.data as OrganizationContextResponse;
}

export async function getMyOrganization(): Promise<MyOrganizationResponse | null> {
  const res = await api.get("/partners/organization/me", {
    headers: orgHeaders(),
  });
  const data = (res.data ?? null) as MyOrganizationResponse | null;
  if (data?.organization?.id) {
    setStoredOrganizationId(data.organization.id);
  } else if (data === null) {
    setStoredOrganizationId(null);
  }
  return data;
}

export async function selectOrganizationContext(organizationId: string) {
  setStoredOrganizationId(organizationId);
  const res = await api.post(
    "/partners/organization/context/select",
    { organizationId },
    { headers: orgHeaders(organizationId) },
  );
  return res.data;
}

export async function leaveOrganization(): Promise<LeaveOrganizationResponse> {
  const res = await api.post(
    "/partners/organization/leave",
    {},
    { headers: orgHeaders() },
  );
  const data = res.data as LeaveOrganizationResponse;
  setStoredOrganizationId(data?.nextOrganizationId ?? null);
  return data;
}

export async function createOrganization(payload: {
  legalName: string;
  tradingName?: string;
  jurisdiction?: string;
  defaultCurrency?: string;
  registrationNumber?: string;
  taxIdentifier?: string;
  registeredAddress?: string;
}) {
  const res = await api.post("/partners/organization", payload, {
    headers: orgHeaders(),
  });
  if (res.data?.organization?.id) {
    setStoredOrganizationId(res.data.organization.id);
  }
  return res.data;
}

export async function updateOrganization(payload: {
  legalName?: string;
  tradingName?: string;
  jurisdiction?: string;
  defaultCurrency?: string;
  registrationNumber?: string;
  taxIdentifier?: string;
  registeredAddress?: string;
}) {
  const res = await api.patch("/partners/organization/me", payload, {
    headers: orgHeaders(),
  });
  return res.data;
}

export async function listOrganizationMembers(): Promise<
  OrganizationMemberItem[]
> {
  const res = await api.get("/partners/organization/members", {
    headers: orgHeaders(),
  });
  return Array.isArray(res.data) ? res.data : (res.data?.members ?? []);
}

export async function inviteOrganizationMember(payload: {
  email: string;
  role: OrganizationRole;
}) {
  const res = await api.post("/partners/organization/members/invite", payload, {
    headers: orgHeaders(),
  });
  return res.data;
}

export async function resendOrganizationInvitation(invitationId: string) {
  const res = await api.post(
    `/partners/organization/invitations/${invitationId}/resend`,
    {},
    { headers: orgHeaders() },
  );
  return res.data;
}

export async function revokeOrganizationInvitation(invitationId: string) {
  const res = await api.post(
    `/partners/organization/invitations/${invitationId}/revoke`,
    {},
    { headers: orgHeaders() },
  );
  return res.data;
}

export async function updateOrganizationMemberRole(
  memberId: string,
  role: OrganizationRole,
) {
  const res = await api.patch(
    `/partners/organization/members/${memberId}/role`,
    { role },
    { headers: orgHeaders() },
  );
  return res.data;
}

export async function updateOrganizationMemberStatus(
  memberId: string,
  status: OrganizationMemberStatus,
) {
  const res = await api.patch(
    `/partners/organization/members/${memberId}/status`,
    { status },
    { headers: orgHeaders() },
  );
  return res.data;
}

export async function getOrganizationAuditLogs(limit = 100) {
  const res = await api.get("/partners/organization/audit-logs", {
    params: { limit },
    headers: orgHeaders(),
  });
  return res.data as OrganizationAuditLogItem[];
}

export async function previewOrganizationInvitation(
  token: string,
): Promise<InvitationPreviewResponse> {
  const res = await api.get("/partners/organization/invitations/preview", {
    params: { token },
  });
  return res.data;
}

export async function acceptOrganizationInvitation(
  token: string,
): Promise<AcceptInvitationResponse> {
  const res = await api.post("/partners/organization/invitations/accept", {
    token,
  });
  if (res.data?.organizationId) {
    setStoredOrganizationId(res.data.organizationId);
  }
  return res.data;
}

export async function declineOrganizationInvitation(token: string) {
  const res = await api.post("/partners/organization/invitations/decline", {
    token,
  });
  return res.data;
}
