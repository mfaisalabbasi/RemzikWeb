"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import styles from "@/app/(public)/styles/Intelligence.module.css";
import Alert from "@/app/integrations/Alert/Alert";
import {
  fetchPublicIntelligenceBySlug,
  IntelligencePost,
} from "@/app/integrations/api/intelligence";

function formatPillarLabel(pillar: IntelligencePost["pillar"]): string {
  switch (pillar) {
    case "REAL_ESTATE":
      return "Pillar 01 · Institutional Real Estate";
    case "TOKENIZATION":
      return "Pillar 02 · RWA Tokenization";
    case "ISLAMIC_FINANCE":
      return "Pillar 03 · Islamic Finance";
    case "INFRASTRUCTURE":
      return "Pillar 04 · Financial Infrastructure";
    case "ENGINEERING":
      return "Pillar 05 · Building Remzik";
    default:
      return pillar;
  }
}

function formatTypeLabel(type: IntelligencePost["type"]): string {
  switch (type) {
    case "REPORT":
      return "Research Report";
    case "INSIGHT":
      return "Insight Article";
    case "INTERVIEW":
      return "Industry Interview";
    case "VIDEO":
      return "Video Briefing";
    default:
      return type;
  }
}

function getBackHref(type: IntelligencePost["type"]): string {
  switch (type) {
    case "REPORT":
      return "/intelligence/research";
    case "INSIGHT":
      return "/intelligence/insights";
    case "INTERVIEW":
      return "/intelligence/interviews";
    case "VIDEO":
      return "/intelligence/videos";
    default:
      return "/intelligence";
  }
}

export default function IntelligenceSlugPage() {
  const params = useParams<{ slug: string }>();
  const slug = typeof params?.slug === "string" ? params.slug : "";

  const [post, setPost] = useState<IntelligencePost | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>("");

  useEffect(() => {
    if (!slug) {
      setLoading(false);
      setError("Invalid publication identifier.");
      return;
    }

    let active = true;

    async function loadPublication() {
      setLoading(true);
      setError("");
      try {
        const data = await fetchPublicIntelligenceBySlug(slug);
        if (active) {
          setPost(data);
        }
      } catch (err: any) {
        if (active) {
          setPost(null);
          setError(
            err?.message ||
              "This publication could not be found or is not yet published.",
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadPublication();
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <section className={styles.heroBlock}>
        <p className={styles.eyebrow}>Remzik Intelligence · Publication</p>
        <h1 className={styles.heading}>Loading Publication…</h1>
        <p className={styles.lead}>
          Fetching research record and editorial notes from Remzik Intelligence.
        </p>
      </section>
    );
  }

  if (error || !post) {
    return (
      <section className={styles.heroBlock}>
        <p className={styles.eyebrow}>Remzik Intelligence · Publication</p>
        <h1 className={styles.heading}>Publication Unavailable</h1>

        {error && (
          <div style={{ marginTop: "0.75rem" }}>
            <Alert type="error" message={error} onClose={() => setError("")} />
          </div>
        )}

        <div className={styles.actionRow}>
          <Link href="/intelligence" className={styles.primaryBtn}>
            Return to Intelligence Home
          </Link>
          <Link href="/intelligence/research" className={styles.secondaryBtn}>
            Browse Research Desk
          </Link>
        </div>
      </section>
    );
  }

  const paragraphs = post.content
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter(Boolean);

  const formattedDate = post.publishedAt
    ? new Date(post.publishedAt).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : null;

  return (
    <article className={styles.stack}>
      <section className={styles.heroBlock}>
        <div className={styles.cardTop}>
          <span className={styles.meta}>
            {formatTypeLabel(post.type)} · {formatPillarLabel(post.pillar)}
          </span>
          <span className={styles.statusBadge}>
            {post.isFeatured
              ? "Featured"
              : post.readingTimeOrDuration || formattedDate || "Published"}
          </span>
        </div>

        <h1 className={styles.heading}>{post.title}</h1>

        {post.subtitle && <p className={styles.lead}>{post.subtitle}</p>}

        {(post.guestName ||
          post.guestRole ||
          post.readingTimeOrDuration ||
          formattedDate) && (
          <p className={styles.sectionNote}>
            {[
              post.guestName
                ? `Guest: ${post.guestName}${post.guestRole ? ` (${post.guestRole})` : ""}`
                : null,
              post.readingTimeOrDuration || null,
              formattedDate ? `Published ${formattedDate}` : null,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        )}

        <div className={styles.noticeBox}>
          <strong>Executive Summary:</strong> {post.summary}
        </div>
      </section>

      <section className={styles.card}>
        <div className={styles.stack}>
          {paragraphs.length > 0 ? (
            paragraphs.map((block, index) => (
              <p
                key={index}
                className={styles.cardText}
                style={{ whiteSpace: "pre-line" }}
              >
                {block}
              </p>
            ))
          ) : (
            <p className={styles.cardText} style={{ whiteSpace: "pre-line" }}>
              {post.content}
            </p>
          )}
        </div>

        <div className={styles.actionRow}>
          {post.mediaUrl && (
            <a
              href={post.mediaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.primaryBtn}
            >
              {post.type === "VIDEO"
                ? "Watch Video Briefing →"
                : post.type === "REPORT"
                  ? "Open Report Document →"
                  : "Open Attached Resource →"}
            </a>
          )}
          <Link href={getBackHref(post.type)} className={styles.secondaryBtn}>
            ← Back to {formatTypeLabel(post.type)}s
          </Link>
          <Link href="/intelligence" className={styles.actionLink}>
            Intelligence Home →
          </Link>
        </div>
      </section>
    </article>
  );
}
