"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import styles from "@/app/(public)/styles/Intelligence.module.css";
import Alert from "@/app/integrations/Alert/Alert";
import {
  fetchPublicIntelligence,
  IntelligencePost,
} from "@/app/integrations/api/intelligence";

const CORE_QUESTIONS = [
  "1. How is your part of the investment industry changing?",
  "2. What are the biggest operational challenges?",
  "3. Which processes still depend on manual administration?",
  "4. What role could digital infrastructure play?",
  "5. What prevents institutions from adopting new technology?",
  "6. What should technology companies understand before approaching your industry?",
];

const TARGET_DOMAINS = [
  "Real estate investment & asset management",
  "Financial institutions & fund operations",
  "Islamic finance & Shariah governance",
  "Fintech & blockchain infrastructure",
  "Legal, regulatory & compliance advisory",
];

export default function InterviewsPage() {
  const [interviews, setInterviews] = useState<IntelligencePost[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>("");

  useEffect(() => {
    let active = true;

    async function loadInterviews() {
      setLoading(true);
      setError("");
      try {
        const data = await fetchPublicIntelligence({ type: "INTERVIEW" });
        if (active) {
          setInterviews(Array.isArray(data) ? data : []);
        }
      } catch (err: any) {
        if (active) {
          setError(err?.message || "Failed to load interviews.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadInterviews();
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <section className={styles.heroBlock}>
        <p className={styles.eyebrow}>
          Remzik Conversations · Interview Series
        </p>
        <h1 className={styles.heading}>Industry Practitioner Interviews</h1>
        <p className={styles.lead}>
          Recorded 20-minute educational conversations with professionals across
          Saudi Arabia and global real-world asset markets. Initial cycle
          target: five published interviews.
        </p>
      </section>

      {error && (
        <div style={{ marginBottom: "1rem" }}>
          <Alert type="error" message={error} onClose={() => setError("")} />
        </div>
      )}

      {!loading && interviews.length > 0 && (
        <>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>Published Conversations</h2>
            <p className={styles.sectionNote}>
              {interviews.length} published practitioner interview
              {interviews.length === 1 ? "" : "s"}
            </p>
          </div>
          <div className={styles.grid}>
            {interviews.map((item) => (
              <article key={item.id} className={styles.card}>
                <div className={styles.cardTop}>
                  <span className={styles.meta}>
                    {item.guestName || "Practitioner"}
                    {item.guestRole ? ` · ${item.guestRole}` : ""}
                  </span>
                  <span className={styles.statusBadge}>
                    {item.readingTimeOrDuration || "Interview"}
                  </span>
                </div>
                <h2 className={styles.cardTitle}>{item.title}</h2>
                <p className={styles.cardText}>{item.summary}</p>
                <div className={styles.actionRow}>
                  <Link
                    href={`/intelligence/${item.slug}`}
                    className={styles.actionLink}
                  >
                    Read Conversation →
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      <div className={styles.grid}>
        <article className={styles.card}>
          <div className={styles.cardTop}>
            <span className={styles.meta}>Discussion Format</span>
            <span className={styles.statusBadge}>6 Core Questions</span>
          </div>
          <h2 className={styles.cardTitle}>Standard Interview Agenda</h2>
          <ul className={styles.list}>
            {CORE_QUESTIONS.map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ul>
        </article>

        <article className={styles.card}>
          <div className={styles.cardTop}>
            <span className={styles.meta}>Participant Scope</span>
            <span className={styles.statusBadge}>Cohort 01 Open</span>
          </div>
          <h2 className={styles.cardTitle}>Practitioner Domains</h2>
          <ul className={styles.list}>
            {TARGET_DOMAINS.map((domain) => (
              <li key={domain}>{domain}</li>
            ))}
          </ul>
          <div className={styles.actionRow}>
            <Link href="/intelligence/about" className={styles.secondaryBtn}>
              Request Interview Slot
            </Link>
          </div>
        </article>
      </div>

      <div className={styles.noticeBox}>
        Published with each participant&apos;s explicit permission.
        Participation in Remzik Conversations is strictly educational and does
        not constitute an endorsement, partnership, or advisory relationship
        with Remzik Protocol.
      </div>
    </>
  );
}
