"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import styles from "@/app/(public)/styles/Intelligence.module.css";
import Alert from "@/app/integrations/Alert/Alert";
import {
  fetchPublicIntelligence,
  IntelligencePillar,
  IntelligencePost,
} from "@/app/integrations/api/intelligence";

const PILLARS: {
  code: string;
  scope: string;
  pillar: IntelligencePillar;
  title: string;
  summary: string;
}[] = [
  {
    code: "Pillar 01",
    scope: "Real Estate",
    pillar: "REAL_ESTATE",
    title: "Institutional Real Estate Investment",
    summary:
      "How institutional real estate investment works, how products and tranches are structured, and where traditional investor reporting breaks down.",
  },
  {
    code: "Pillar 02",
    scope: "Tokenization",
    pillar: "TOKENIZATION",
    title: "Real-World Asset Tokenization",
    summary:
      "Technical architecture, digital ownership records versus legal title registration, custody, investor identity, and primary/secondary workflows.",
  },
  {
    code: "Pillar 03",
    scope: "Islamic Finance",
    pillar: "ISLAMIC_FINANCE",
    title: "Islamic Finance & Digital Investment",
    summary:
      "General educational explanations of asset-backed structures, risk sharing, contractual design, and why formal Shariah governance matters.",
  },
  {
    code: "Pillar 04",
    scope: "Infrastructure",
    pillar: "INFRASTRUCTURE",
    title: "Institutional Financial Infrastructure",
    summary:
      "Asset onboarding, organization and team permissions, multi-tenancy, compliance controls, audit trails, and lifecycle administration.",
  },
  {
    code: "Pillar 05",
    scope: "Engineering",
    pillar: "ENGINEERING",
    title: "Building Remzic",
    summary:
      "Architecture notes, Web2 and Web3 workflow integration lessons, and sandbox demonstrations using clearly labeled fictional data.",
  },
];

const CHANNELS = [
  {
    meta: "Flagship Report",
    status: "Phase 1 Deliverable",
    title:
      "Saudi Arabia Real Estate Investment and Institutional Infrastructure: 2027 Outlook",
    summary:
      "10–15 page research report examining institutional workflows, REGA registry-linked tokenization standards, CMA oversight boundaries, and Islamic finance considerations.",
    href: "/intelligence/research",
    cta: "Open Research Desk →",
  },
  {
    meta: "Interview Series",
    status: "Initial Cohort: 5",
    title: "Remzic Conversations",
    summary:
      "Structured practitioner interviews covering manual administration bottlenecks, technology adoption barriers, and operational requirements.",
    href: "/intelligence/interviews",
    cta: "View Interview Format →",
  },
  {
    meta: "Sandbox Walkthrough",
    status: "Fictional Example",
    title: "Riyadh Commercial Property — Fictional Example",
    summary:
      "End-to-end demonstration of asset onboarding, permissions, tranche setup, investor records, tokenization workflow, reporting, and audit logs.",
    href: "/intelligence/videos",
    cta: "Explore Video Briefings →",
  },
];

export default function IntelligenceHomePage() {
  const [selectedPillar, setSelectedPillar] = useState<
    IntelligencePillar | "ALL"
  >("ALL");
  const [posts, setPosts] = useState<IntelligencePost[]>([]);
  const [loadingPosts, setLoadingPosts] = useState<boolean>(true);
  const [feedError, setFeedError] = useState<string>("");

  useEffect(() => {
    let active = true;

    async function loadPublications() {
      setLoadingPosts(true);
      setFeedError("");
      try {
        const data = await fetchPublicIntelligence(
          selectedPillar === "ALL" ? undefined : { pillar: selectedPillar },
        );
        if (active) {
          setPosts(Array.isArray(data) ? data : []);
        }
      } catch (err: any) {
        if (active) {
          setFeedError(
            err?.message ||
              "Unable to load published intelligence right now. Please try again.",
          );
        }
      } finally {
        if (active) {
          setLoadingPosts(false);
        }
      }
    }

    loadPublications();
    return () => {
      active = false;
    };
  }, [selectedPillar]);

  return (
    <>
      <section className={styles.heroBlock}>
        <p className={styles.eyebrow}>
          Remzic Intelligence · Starting Market: Saudi Arabia
        </p>
        <h1 className={styles.heading}>
          Institutional Research on Real-World Asset Infrastructure
        </h1>
        <p className={styles.lead}>
          Remzic Intelligence investigates how institutional real estate
          investment, back-office administration, tokenization, and Islamic
          finance structures work in practice—built to educate the market and
          inform Remzic Protocol.
        </p>
        <div className={styles.actionRow}>
          <Link href="/intelligence/research" className={styles.primaryBtn}>
            Flagship 2027 Report
          </Link>
          <Link href="/intelligence/newsletter" className={styles.secondaryBtn}>
            Biweekly Newsletter
          </Link>
          <Link href="/intelligence/about" className={styles.actionLink}>
            Institutional Early Access →
          </Link>
        </div>
      </section>

      <div className={styles.sectionHeader}>
        <h2 className={styles.sectionTitle}>Five Core Research Pillars</h2>
        <p className={styles.sectionNote}>
          {selectedPillar === "ALL"
            ? "Click a pillar to filter live publications"
            : `Filtered by ${selectedPillar.replace("_", " ")}`}
        </p>
      </div>

      <div className={styles.grid}>
        {PILLARS.map((pillar) => {
          const isSelected = selectedPillar === pillar.pillar;
          return (
            <article
              key={pillar.code}
              className={styles.card}
              role="button"
              tabIndex={0}
              onClick={() =>
                setSelectedPillar(isSelected ? "ALL" : pillar.pillar)
              }
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setSelectedPillar(isSelected ? "ALL" : pillar.pillar);
                }
              }}
              style={{
                cursor: "pointer",
                outline: isSelected ? "2px solid #0d5c46" : undefined,
              }}
            >
              <div className={styles.cardTop}>
                <span className={styles.meta}>{pillar.code}</span>
                <span className={styles.statusBadge}>
                  {isSelected ? `${pillar.scope} · Active` : pillar.scope}
                </span>
              </div>
              <h3 className={styles.cardTitle}>{pillar.title}</h3>
              <p className={styles.cardText}>{pillar.summary}</p>
            </article>
          );
        })}
      </div>

      <div className={styles.sectionHeader}>
        <h2 className={styles.sectionTitle}>Latest Published Research</h2>
        <p className={styles.sectionNote}>
          {selectedPillar === "ALL" ? (
            "Live entries published from Remzic Editorial Desk"
          ) : (
            <button
              type="button"
              onClick={() => setSelectedPillar("ALL")}
              className={styles.actionLink}
              style={{
                background: "none",
                border: "none",
                padding: 0,
                cursor: "pointer",
              }}
            >
              Reset pillar filter →
            </button>
          )}
        </p>
      </div>

      {feedError && (
        <div style={{ marginBottom: "1rem" }}>
          <Alert
            type="error"
            message={feedError}
            onClose={() => setFeedError("")}
          />
        </div>
      )}

      {loadingPosts ? (
        <div className={styles.grid}>
          <article className={styles.card}>
            <p className={styles.cardText}>Loading published intelligence...</p>
          </article>
        </div>
      ) : posts.length === 0 ? (
        <div className={styles.grid}>
          <article className={styles.card}>
            <p className={styles.cardText}>
              No published publications match this view yet. Publish an entry
              from the Admin Intelligence desk to make it live here.
            </p>
          </article>
        </div>
      ) : (
        <div className={styles.grid}>
          {posts.map((post) => (
            <article key={post.id} className={styles.card}>
              <div className={styles.cardTop}>
                <span className={styles.meta}>
                  {post.type}
                  {post.readingTimeOrDuration
                    ? ` · ${post.readingTimeOrDuration}`
                    : ""}
                </span>
                <span className={styles.statusBadge}>
                  {post.isFeatured ? "Featured" : post.pillar.replace("_", " ")}
                </span>
              </div>
              <h3 className={styles.cardTitle}>{post.title}</h3>
              <p className={styles.cardText}>{post.summary}</p>
              <div className={styles.actionRow}>
                <Link
                  href={`/intelligence/${post.slug}`}
                  className={styles.actionLink}
                >
                  Read Publication →
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}

      <div className={styles.sectionHeader}>
        <h2 className={styles.sectionTitle}>Core Programme Tracks</h2>
        <p className={styles.sectionNote}>90-day initial execution cycle</p>
      </div>

      <div className={styles.grid}>
        {CHANNELS.map((item) => (
          <article key={item.title} className={styles.card}>
            <div className={styles.cardTop}>
              <span className={styles.meta}>{item.meta}</span>
              <span className={styles.statusBadge}>{item.status}</span>
            </div>
            <h3 className={styles.cardTitle}>{item.title}</h3>
            <p className={styles.cardText}>{item.summary}</p>
            <div className={styles.actionRow}>
              <Link href={item.href} className={styles.actionLink}>
                {item.cta}
              </Link>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
