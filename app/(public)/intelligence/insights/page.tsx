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

const PILLAR_FILTERS: {
  label: string;
  value: "ALL" | IntelligencePillar;
}[] = [
  { label: "All", value: "ALL" },
  { label: "Institutional Real Estate", value: "REAL_ESTATE" },
  { label: "RWA Tokenization", value: "TOKENIZATION" },
  { label: "Islamic Finance", value: "ISLAMIC_FINANCE" },
  { label: "Financial Infrastructure", value: "INFRASTRUCTURE" },
  { label: "Building Remzik", value: "ENGINEERING" },
];

export default function InsightsPage() {
  const [selected, setSelected] = useState<"ALL" | IntelligencePillar>("ALL");
  const [posts, setPosts] = useState<IntelligencePost[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>("");

  useEffect(() => {
    let active = true;

    async function loadInsights() {
      setLoading(true);
      setError("");
      try {
        const data = await fetchPublicIntelligence({
          type: "INSIGHT",
          ...(selected !== "ALL" ? { pillar: selected } : {}),
        });
        if (active) {
          setPosts(Array.isArray(data) ? data : []);
        }
      } catch (err: any) {
        if (active) {
          setError(err?.message || "Failed to load insight publications.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadInsights();
    return () => {
      active = false;
    };
  }, [selected]);

  return (
    <>
      <section className={styles.heroBlock}>
        <p className={styles.eyebrow}>Insights · Five-Pillar Index</p>
        <h1 className={styles.heading}>Operational Briefs &amp; Analysis</h1>
        <p className={styles.lead}>
          Concise breakdowns published alongside LinkedIn and biweekly
          newsletter dispatches. Filter by research pillar below.
        </p>
      </section>

      <div
        className={styles.filterRow}
        role="tablist"
        aria-label="Filter by pillar"
      >
        {PILLAR_FILTERS.map((pillar) => (
          <button
            key={pillar.value}
            type="button"
            role="tab"
            aria-selected={selected === pillar.value}
            onClick={() => setSelected(pillar.value)}
            className={`${styles.filterBtn} ${
              selected === pillar.value ? styles.filterBtnActive : ""
            }`}
          >
            {pillar.label}
          </button>
        ))}
      </div>

      {error && (
        <div style={{ marginBottom: "1rem" }}>
          <Alert type="error" message={error} onClose={() => setError("")} />
        </div>
      )}

      {loading ? (
        <div className={styles.grid}>
          <article className={styles.card}>
            <p className={styles.cardText}>Loading insight briefs...</p>
          </article>
        </div>
      ) : posts.length === 0 ? (
        <div className={styles.grid}>
          <article className={styles.card}>
            <p className={styles.cardText}>
              No published Insight articles found for this pillar yet. Publish
              an INSIGHT post from `/admin/intelligence` to display it here.
            </p>
          </article>
        </div>
      ) : (
        <div className={styles.grid}>
          {posts.map((item) => (
            <article key={item.id} className={styles.card}>
              <div className={styles.cardTop}>
                <span className={styles.meta}>
                  {item.pillar.replace("_", " ")}
                </span>
                <span className={styles.statusBadge}>
                  {item.readingTimeOrDuration || "Published"}
                </span>
              </div>
              <h2 className={styles.cardTitle}>{item.title}</h2>
              <p className={styles.cardText}>{item.summary}</p>
              <div className={styles.actionRow}>
                <Link
                  href={`/intelligence/${item.slug}`}
                  className={styles.actionLink}
                >
                  Read Brief →
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
