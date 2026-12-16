"use client";

import React, { useEffect, useState } from "react";
import {
  IntelligencePillar,
  IntelligencePost,
  IntelligenceStatus,
  IntelligenceType,
  UpsertIntelligencePayload,
  createAdminIntelligence,
  deleteAdminIntelligence,
  fetchAdminIntelligence,
  updateAdminIntelligence,
} from "../../../../integrations/api/intelligence";
import Alert from "../../../../integrations/Alert/Alert";

const TYPE_OPTIONS: { value: IntelligenceType; label: string }[] = [
  { value: "REPORT", label: "Research Report" },
  { value: "INSIGHT", label: "Insight Article" },
  { value: "INTERVIEW", label: "Industry Interview" },
  { value: "VIDEO", label: "Video / Walkthrough" },
];

const PILLAR_OPTIONS: { value: IntelligencePillar; label: string }[] = [
  { value: "REAL_ESTATE", label: "01 · Institutional Real Estate" },
  { value: "TOKENIZATION", label: "02 · RWA Tokenization" },
  { value: "ISLAMIC_FINANCE", label: "03 · Islamic Finance" },
  { value: "INFRASTRUCTURE", label: "04 · Financial Infrastructure" },
  { value: "ENGINEERING", label: "05 · Building Remzik" },
];

const EMPTY_FORM: UpsertIntelligencePayload = {
  title: "",
  slug: "",
  subtitle: "",
  type: "REPORT",
  pillar: "REAL_ESTATE",
  status: "DRAFT",
  summary: "",
  content: "",
  coverImageUrl: "",
  mediaUrl: "",
  guestName: "",
  guestRole: "",
  readingTimeOrDuration: "",
  isFeatured: false,
};

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function getFriendlyIntelligenceError(rawMessage: unknown): string {
  const msg = Array.isArray(rawMessage)
    ? rawMessage.join(" ").toLowerCase()
    : typeof rawMessage === "string"
      ? rawMessage.toLowerCase()
      : "";

  if (
    msg.includes("slug") &&
    (msg.includes("exist") ||
      msg.includes("unique") ||
      msg.includes("duplicate"))
  ) {
    return "A publication with this slug already exists. Choose a different custom slug or leave it blank to auto-generate.";
  }
  if (
    msg.includes("unauthorized") ||
    msg.includes("401") ||
    msg.includes("forbidden") ||
    msg.includes("403")
  ) {
    return "Your admin session has expired or lacks permission. Please sign in again as an administrator.";
  }
  if (
    msg.includes("network") ||
    msg.includes("failed to fetch") ||
    msg.includes("connection refused")
  ) {
    return "Connection error. Please check your network connection and ensure the API server is running.";
  }
  if (msg.includes("500") || msg.includes("server error")) {
    return "Our servers encountered an unexpected error while saving. Please try again.";
  }

  return typeof rawMessage === "string" && rawMessage.trim() !== ""
    ? rawMessage
    : "Unable to complete the request. Please review your fields and try again.";
}

function validatePublicationPayload(
  payload: UpsertIntelligencePayload,
): string | null {
  const title = payload.title.trim();
  const summary = payload.summary.trim();
  const content = payload.content.trim();
  const slug = (payload.slug || "").trim();
  const mediaUrl = (payload.mediaUrl || "").trim();
  const coverImageUrl = (payload.coverImageUrl || "").trim();
  const guestName = (payload.guestName || "").trim();
  const guestRole = (payload.guestRole || "").trim();

  if (title.length < 5) {
    return "Publication title must be at least 5 characters long.";
  }
  if (title.length > 220) {
    return "Publication title cannot exceed 220 characters.";
  }

  if (slug && !SLUG_REGEX.test(slug)) {
    return "Custom slug may only contain lowercase letters, numbers, and single hyphens (e.g., saudi-real-estate-2027-outlook).";
  }

  if (payload.type === "INTERVIEW" && !guestName) {
    return "Please enter the interview guest name for Industry Interview publications.";
  }
  if (guestRole && !guestName) {
    return "Please enter the guest's name when specifying a guest title or organization.";
  }

  if (mediaUrl && !isValidHttpUrl(mediaUrl)) {
    return "Media / Report URL must be a valid http:// or https:// link.";
  }
  if (coverImageUrl && !isValidHttpUrl(coverImageUrl)) {
    return "Cover Image URL must be a valid http:// or https:// link.";
  }

  if (summary.length < 20) {
    return "Executive summary must be at least 20 characters so listing cards have meaningful context.";
  }
  if (summary.length > 600) {
    return "Executive summary cannot exceed 600 characters.";
  }

  if (content.length < 40) {
    return "Full body content must be at least 40 characters before saving or publishing.";
  }

  return null;
}

export default function AdminIntelligencePage() {
  const [posts, setPosts] = useState<IntelligencePost[]>([]);
  const [form, setForm] = useState<UpsertIntelligencePayload>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<string>("ALL");
  const [filterStatus, setFilterStatus] = useState<string>("ALL");
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [message, setMessage] = useState<string>("");
  const [error, setError] = useState<string>("");

  async function loadPosts() {
    setLoading(true);
    setError("");
    try {
      const data = await fetchAdminIntelligence();
      setPosts(data);
    } catch (err: any) {
      setError(
        getFriendlyIntelligenceError(
          err?.response?.data?.message || err?.message,
        ),
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPosts();
  }, []);

  function resetForm() {
    setForm(EMPTY_FORM);
    setEditingId(null);
  }

  function handleEdit(post: IntelligencePost) {
    setEditingId(post.id);
    setMessage("");
    setError("");
    setForm({
      title: post.title,
      slug: post.slug,
      subtitle: post.subtitle || "",
      type: post.type,
      pillar: post.pillar,
      status: post.status,
      summary: post.summary,
      content: post.content,
      coverImageUrl: post.coverImageUrl || "",
      mediaUrl: post.mediaUrl || "",
      guestName: post.guestName || "",
      guestRole: post.guestRole || "",
      readingTimeOrDuration: post.readingTimeOrDuration || "",
      isFeatured: post.isFeatured,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSubmit(
    e: React.FormEvent,
    overrideStatus?: IntelligenceStatus,
  ) {
    e.preventDefault();
    setMessage("");
    setError("");

    const normalizedSlug = (form.slug || "").trim().toLowerCase();
    const payload: UpsertIntelligencePayload = {
      ...form,
      title: form.title.trim(),
      slug: normalizedSlug || undefined,
      subtitle: (form.subtitle || "").trim() || undefined,
      summary: form.summary.trim(),
      content: form.content.trim(),
      coverImageUrl: (form.coverImageUrl || "").trim() || undefined,
      mediaUrl: (form.mediaUrl || "").trim() || undefined,
      guestName: (form.guestName || "").trim() || undefined,
      guestRole: (form.guestRole || "").trim() || undefined,
      readingTimeOrDuration:
        (form.readingTimeOrDuration || "").trim() || undefined,
      status: overrideStatus ?? form.status,
    };

    const validationError = validatePublicationPayload(payload);
    if (validationError) {
      setError(validationError);
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        await updateAdminIntelligence(editingId, payload);
        setMessage("Publication updated and synced.");
      } else {
        await createAdminIntelligence(payload);
        setMessage(
          payload.status === "PUBLISHED"
            ? "Publication created and published live."
            : "Draft saved to Intelligence desk.",
        );
      }
      resetForm();
      await loadPosts();
    } catch (err: any) {
      setError(
        getFriendlyIntelligenceError(
          err?.response?.data?.message || err?.message,
        ),
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleQuickStatusToggle(post: IntelligencePost) {
    setError("");
    setMessage("");
    const nextStatus: IntelligenceStatus =
      post.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    try {
      await updateAdminIntelligence(post.id, { status: nextStatus });
      setMessage(
        nextStatus === "PUBLISHED"
          ? `"${post.title}" is now published.`
          : `"${post.title}" moved back to draft.`,
      );
      await loadPosts();
    } catch (err: any) {
      setError(
        getFriendlyIntelligenceError(
          err?.response?.data?.message || err?.message,
        ),
      );
    }
  }

  async function handleQuickFeaturedToggle(post: IntelligencePost) {
    setError("");
    setMessage("");
    try {
      await updateAdminIntelligence(post.id, { isFeatured: !post.isFeatured });
      setMessage(
        !post.isFeatured
          ? `"${post.title}" featured on Intelligence Home.`
          : `"${post.title}" removed from featured spotlight.`,
      );
      await loadPosts();
    } catch (err: any) {
      setError(
        getFriendlyIntelligenceError(
          err?.response?.data?.message || err?.message,
        ),
      );
    }
  }

  async function handleDelete(id: string) {
    setError("");
    setMessage("");
    try {
      await deleteAdminIntelligence(id);
      if (editingId === id) resetForm();
      setMessage("Publication removed.");
      await loadPosts();
    } catch (err: any) {
      setError(
        getFriendlyIntelligenceError(
          err?.response?.data?.message || err?.message,
        ),
      );
    }
  }

  const filteredPosts = posts.filter((post) => {
    if (filterType !== "ALL" && post.type !== filterType) return false;
    if (filterStatus !== "ALL" && post.status !== filterStatus) return false;
    return true;
  });

  return (
    <div className="space-y-8 p-6 bg-[#f8faf9] min-h-screen text-[#0f1f19]">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e2e8e5] pb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0d5c46]">
            Remzic Protocol · Editorial & Research Desk
          </p>
          <h1 className="text-2xl font-bold text-[#07291e]">
            Remzic Intelligence Publisher
          </h1>
        </div>
        {editingId && (
          <button
            type="button"
            onClick={resetForm}
            className="px-4 py-2 text-sm font-medium rounded-lg border border-[#cbd5d0] bg-white hover:bg-[#f1f5f3]"
          >
            Cancel Editing (+ New Post)
          </button>
        )}
      </div>

      {error && (
        <Alert type="error" message={error} onClose={() => setError("")} />
      )}
      {message && (
        <Alert
          type="success"
          message={message}
          onClose={() => setMessage("")}
        />
      )}

      {/* Composer Form */}
      <form
        noValidate
        onSubmit={(e) => handleSubmit(e)}
        className="bg-white rounded-xl border border-[#e2e8e5] p-6 shadow-sm space-y-5"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-[#07291e]">
            {editingId ? "Edit Publication" : "Create New Publication"}
          </h2>
          <label className="inline-flex items-center gap-2 text-sm font-medium text-[#07291e] cursor-pointer">
            <input
              type="checkbox"
              checked={form.isFeatured}
              onChange={(e) =>
                setForm({ ...form, isFeatured: e.target.checked })
              }
              className="rounded border-[#cbd5d0]"
            />
            Feature on Intelligence Home
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-[#475569] mb-1">
              Content Type
            </label>
            <select
              value={form.type}
              onChange={(e) =>
                setForm({ ...form, type: e.target.value as IntelligenceType })
              }
              className="w-full rounded-lg border border-[#cbd5d0] px-3 py-2 text-sm bg-white"
            >
              {TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-[#475569] mb-1">
              Research Pillar
            </label>
            <select
              value={form.pillar}
              onChange={(e) =>
                setForm({
                  ...form,
                  pillar: e.target.value as IntelligencePillar,
                })
              }
              className="w-full rounded-lg border border-[#cbd5d0] px-3 py-2 text-sm bg-white"
            >
              {PILLAR_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-[#475569] mb-1">
              Status
            </label>
            <select
              value={form.status}
              onChange={(e) =>
                setForm({
                  ...form,
                  status: e.target.value as IntelligenceStatus,
                })
              }
              className="w-full rounded-lg border border-[#cbd5d0] px-3 py-2 text-sm bg-white"
            >
              <option value="DRAFT">Draft</option>
              <option value="PUBLISHED">Published</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-[#475569] mb-1">
              Title *
            </label>
            <input
              type="text"
              placeholder="Saudi Arabia Real Estate Investment and Institutional Infrastructure: 2027 Outlook"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full rounded-lg border border-[#cbd5d0] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-[#475569] mb-1">
              Custom Slug (Optional — auto-generated from title)
            </label>
            <input
              type="text"
              placeholder="saudi-real-estate-2027-outlook"
              value={form.slug || ""}
              onChange={(e) => setForm({ ...form, slug: e.target.value })}
              className="w-full rounded-lg border border-[#cbd5d0] px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-[#475569] mb-1">
              Subtitle
            </label>
            <input
              type="text"
              placeholder="Institutional workflows, market dynamics, and infrastructure readiness"
              value={form.subtitle || ""}
              onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
              className="w-full rounded-lg border border-[#cbd5d0] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-[#475569] mb-1">
              Read Time or Duration
            </label>
            <input
              type="text"
              placeholder="e.g., 12 min read or 14:20"
              value={form.readingTimeOrDuration || ""}
              onChange={(e) =>
                setForm({ ...form, readingTimeOrDuration: e.target.value })
              }
              className="w-full rounded-lg border border-[#cbd5d0] px-3 py-2 text-sm"
            />
          </div>
        </div>

        {/* Conditional fields for Interviews & Media/Reports */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-[#475569] mb-1">
              Media / Report URL (YouTube or PDF)
            </label>
            <input
              type="text"
              placeholder="https://..."
              value={form.mediaUrl || ""}
              onChange={(e) => setForm({ ...form, mediaUrl: e.target.value })}
              className="w-full rounded-lg border border-[#cbd5d0] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-[#475569] mb-1">
              Interview Guest Name{" "}
              {form.type === "INTERVIEW" ? "*" : "(If Interview)"}
            </label>
            <input
              type="text"
              placeholder="Guest name"
              value={form.guestName || ""}
              onChange={(e) => setForm({ ...form, guestName: e.target.value })}
              className="w-full rounded-lg border border-[#cbd5d0] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-[#475569] mb-1">
              Guest Title / Organization
            </label>
            <input
              type="text"
              placeholder="e.g., Head of Real Estate Investments"
              value={form.guestRole || ""}
              onChange={(e) => setForm({ ...form, guestRole: e.target.value })}
              className="w-full rounded-lg border border-[#cbd5d0] px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase text-[#475569] mb-1">
            Executive Summary / Card Excerpt *
          </label>
          <textarea
            rows={2}
            placeholder="Concise summary shown on cards and listings (min 20 characters)..."
            value={form.summary}
            onChange={(e) => setForm({ ...form, summary: e.target.value })}
            className="w-full rounded-lg border border-[#cbd5d0] px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase text-[#475569] mb-1">
            Full Body Content (Markdown / Paragraphs) *
          </label>
          <textarea
            rows={8}
            placeholder="Write the full research brief, insight article, interview notes, or video companion notes..."
            value={form.content}
            onChange={(e) => setForm({ ...form, content: e.target.value })}
            className="w-full rounded-lg border border-[#cbd5d0] px-3 py-2 text-sm font-mono"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            disabled={saving}
            onClick={(e) => handleSubmit(e as any, "DRAFT")}
            className="px-4 py-2.5 rounded-lg border border-[#07291e] text-[#07291e] text-sm font-semibold hover:bg-[#f1f5f3] disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save as Draft"}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={(e) => handleSubmit(e as any, "PUBLISHED")}
            className="px-5 py-2.5 rounded-lg bg-[#07291e] text-white text-sm font-semibold hover:bg-[#0d4231] disabled:opacity-50"
          >
            {saving ? "Publishing..." : "Publish Live"}
          </button>
        </div>
      </form>

      {/* Published & Draft Posts Table */}
      <div className="bg-white rounded-xl border border-[#e2e8e5] p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-[#07291e]">
            Publications ({filteredPosts.length})
          </h2>
          <div className="flex items-center gap-2">
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="rounded-lg border border-[#cbd5d0] px-3 py-1.5 text-sm bg-white"
            >
              <option value="ALL">All Types</option>
              {TYPE_OPTIONS.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="rounded-lg border border-[#cbd5d0] px-3 py-1.5 text-sm bg-white"
            >
              <option value="ALL">All Statuses</option>
              <option value="PUBLISHED">Published</option>
              <option value="DRAFT">Draft</option>
            </select>
          </div>
        </div>

        {loading ? (
          <p className="text-sm text-[#64748b] py-6">Loading publications...</p>
        ) : filteredPosts.length === 0 ? (
          <p className="text-sm text-[#64748b] py-6">
            No Intelligence entries found. Create your first post above.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#e2e8e5] text-xs uppercase text-[#64748b]">
                  <th className="py-3 pr-4">Title</th>
                  <th className="py-3 px-3">Type</th>
                  <th className="py-3 px-3">Pillar</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3">Featured</th>
                  <th className="py-3 pl-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef2f0]">
                {filteredPosts.map((post) => (
                  <tr key={post.id} className="hover:bg-[#f9fbfa]">
                    <td className="py-3 pr-4 font-medium text-[#07291e]">
                      <div>{post.title}</div>
                      <div className="text-xs text-[#64748b]">
                        /intelligence/{post.slug}
                      </div>
                    </td>
                    <td className="py-3 px-3">{post.type}</td>
                    <td className="py-3 px-3">{post.pillar}</td>
                    <td className="py-3 px-3">
                      <button
                        type="button"
                        onClick={() => handleQuickStatusToggle(post)}
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                          post.status === "PUBLISHED"
                            ? "bg-[#dcfce7] text-[#166534]"
                            : "bg-[#fef3c7] text-[#92400e]"
                        }`}
                      >
                        {post.status}
                      </button>
                    </td>
                    <td className="py-3 px-3">
                      <button
                        type="button"
                        onClick={() => handleQuickFeaturedToggle(post)}
                        className={`px-2.5 py-1 rounded-md text-xs font-medium border ${
                          post.isFeatured
                            ? "bg-[#07291e] text-white border-[#07291e]"
                            : "bg-white text-[#475569] border-[#cbd5d0]"
                        }`}
                      >
                        {post.isFeatured ? "Featured" : "Standard"}
                      </button>
                    </td>
                    <td className="py-3 pl-3 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleEdit(post)}
                        className="px-2.5 py-1 rounded border border-[#cbd5d0] text-xs font-medium hover:bg-[#f1f5f3]"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(post.id)}
                        className="px-2.5 py-1 rounded border border-[#fecaca] text-[#b91c1c] text-xs font-medium hover:bg-[#fef2f2]"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
