export type IntelligenceType = "REPORT" | "INSIGHT" | "INTERVIEW" | "VIDEO";

export type IntelligencePillar =
  | "REAL_ESTATE"
  | "TOKENIZATION"
  | "ISLAMIC_FINANCE"
  | "INFRASTRUCTURE"
  | "ENGINEERING";

export type IntelligenceStatus = "DRAFT" | "PUBLISHED";

export interface IntelligencePost {
  id: string;
  slug: string;
  title: string;
  subtitle?: string | null;
  type: IntelligenceType;
  pillar: IntelligencePillar;
  status: IntelligenceStatus;
  summary: string;
  content: string;
  coverImageUrl?: string | null;
  mediaUrl?: string | null;
  guestName?: string | null;
  guestRole?: string | null;
  readingTimeOrDuration?: string | null;
  isFeatured: boolean;
  publishedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UpsertIntelligencePayload {
  title: string;
  slug?: string;
  subtitle?: string;
  type: IntelligenceType;
  pillar: IntelligencePillar;
  status: IntelligenceStatus;
  summary: string;
  content: string;
  coverImageUrl?: string;
  mediaUrl?: string;
  guestName?: string;
  guestRole?: string;
  readingTimeOrDuration?: string;
  isFeatured: boolean;
}

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
  "http://localhost:5557";

function getAuthHeaders(token?: string): HeadersInit {
  const resolvedToken =
    token ||
    (typeof window !== "undefined"
      ? localStorage.getItem("accessToken") ||
        localStorage.getItem("token") ||
        ""
      : "");

  return {
    "Content-Type": "application/json",
    ...(resolvedToken ? { Authorization: `Bearer ${resolvedToken}` } : {}),
  };
}

export async function fetchPublicIntelligence(params?: {
  type?: IntelligenceType;
  pillar?: IntelligencePillar;
  featured?: boolean;
  search?: string;
}): Promise<IntelligencePost[]> {
  const qs = new URLSearchParams();
  if (params?.type) qs.set("type", params.type);
  if (params?.pillar) qs.set("pillar", params.pillar);
  if (params?.featured) qs.set("featured", "true");
  if (params?.search) qs.set("search", params.search);

  const url = `${API_BASE}/intelligence${qs.toString() ? `?${qs.toString()}` : ""}`;
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load Intelligence posts");
  return res.json();
}

export async function fetchPublicIntelligenceBySlug(
  slug: string,
): Promise<IntelligencePost> {
  const res = await fetch(`${API_BASE}/intelligence/${slug}`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Publication not found");
  return res.json();
}

export async function fetchAdminIntelligence(
  token?: string,
): Promise<IntelligencePost[]> {
  const res = await fetch(`${API_BASE}/intelligence/admin/all`, {
    headers: getAuthHeaders(token),
    credentials: "include",
    cache: "no-store",
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to load admin posts");
  }
  return res.json();
}

export async function createAdminIntelligence(
  payload: UpsertIntelligencePayload,
  token?: string,
): Promise<IntelligencePost> {
  const res = await fetch(`${API_BASE}/intelligence/admin`, {
    method: "POST",
    headers: getAuthHeaders(token),
    credentials: "include",
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to create post");
  }
  return res.json();
}

export async function updateAdminIntelligence(
  id: string,
  payload: Partial<UpsertIntelligencePayload>,
  token?: string,
): Promise<IntelligencePost> {
  const res = await fetch(`${API_BASE}/intelligence/admin/${id}`, {
    method: "PATCH",
    headers: getAuthHeaders(token),
    credentials: "include",
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to update post");
  }
  return res.json();
}

export async function deleteAdminIntelligence(
  id: string,
  token?: string,
): Promise<void> {
  const res = await fetch(`${API_BASE}/intelligence/admin/${id}`, {
    method: "DELETE",
    headers: getAuthHeaders(token),
    credentials: "include",
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to delete post");
  }
}

export async function subscribeIntelligenceNewsletter(payload: {
  email: string;
  fullName?: string;
  organization?: string;
}): Promise<{ subscribed: boolean }> {
  const res = await fetch(`${API_BASE}/intelligence/newsletter/subscribe`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || "Subscription failed");
  }
  return data;
}
