"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import styles from "@/app/(public)/styles/Intelligence.module.css";
import Alert from "@/app/integrations/Alert/Alert";
import {
  fetchPublicIntelligence,
  IntelligencePost,
} from "@/app/integrations/api/intelligence";

const REPORT_SECTIONS = [
  "1. Executive summary",
  "2. Saudi real estate investment landscape",
  "3. Institutional real estate investment models",
  "4. How investment managers operate",
  "5. Asset onboarding and investment administration",
  "6. Investor management and reporting challenges",
  "7. The role of financial technology",
  "8. Real-world asset tokenization and registry linkage",
  "9. Islamic finance considerations",
  "10. Regulatory and operational challenges (REGA, CMA, SAMA)",
  "11. Opportunities for institutional infrastructure",
  "12. Conclusions and future outlook",
  "13. References and research methodology",
];

const RESEARCH_STANDARDS = [
  "Cite identifiable primary sources with explicit publication dates.",
  "Separate verified facts from estimates, projections, and commentary.",
  "Distinguish announced sandbox pilots from live commercial authorization.",
  "Avoid unverified market-size claims or implied investment returns.",
];

export default function ResearchPage() {
  const [reports, setReports] = useState<IntelligencePost[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>("");

  useEffect(() => {
    let active = true;

    async function loadReports() {
      setLoading(true);
      setError("");
      try {
        const data = await fetchPublicIntelligence({ type: "REPORT" });
        if (active) {
          setReports(Array.isArray(data) ? data : []);
        }
      } catch (err: any) {
        if (active) {
          setError(err?.message || "Failed to load research reports.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadReports();
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <section className={styles.heroBlock}>
        <p className={styles.eyebrow}>Research Desk · Publications</p>
        <h1 className={styles.heading}>Institutional Research Reports</h1>
        <p className={styles.lead}>
          Long-form educational reports examining real estate investment
          administration, registry-linked tokenization standards, and digital
          financial infrastructure.
        </p>
      </section>

      {error && (
        <div style={{ marginBottom: "1rem" }}>
          <Alert type="error" message={error} onClose={() => setError("")} />
        </div>
      )}

      <div className={styles.stack}>
        {!loading &&
          reports.map((report) => (
            <article key={report.id} className={styles.card}>
              <div className={styles.cardTop}>
                <span className={styles.meta}>
                  {report.pillar.replace("_", " ")}
                  {report.readingTimeOrDuration
                    ? ` · ${report.readingTimeOrDuration}`
                    : ""}
                </span>
                <span className={styles.statusBadge}>Published Report</span>
              </div>
              <h2 className={styles.cardTitle}>{report.title}</h2>
              <p className={styles.cardText}>{report.summary}</p>
              <div className={styles.actionRow}>
                <Link
                  href={`/intelligence/${report.slug}`}
                  className={styles.primaryBtn}
                >
                  Read Report →
                </Link>
                {report.mediaUrl && (
                  <a
                    href={report.mediaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.secondaryBtn}
                  >
                    Open Report Document
                  </a>
                )}
              </div>
            </article>
          ))}

        <article className={styles.card}>
          <div className={styles.cardTop}>
            <span className={styles.meta}>Flagship Report · 10–15 Pages</span>
            <span className={styles.statusBadge}>
              Edition 01 · In Preparation
            </span>
          </div>
          <h2 className={styles.cardTitle}>
            Saudi Arabia Real Estate Investment and Institutional
            Infrastructure: 2027 Outlook
          </h2>
          <p className={styles.cardText}>
            Understanding institutional investment workflows, digital
            infrastructure, and the operational opportunities and limits of
            real-world asset tokenization—including REGA&apos;s January 2026
            technical tokenization standards linked to the national property
            register and CMA oversight for securities-like instruments.
          </p>

          <ul className={styles.list}>
            {REPORT_SECTIONS.map((section) => (
              <li key={section}>{section}</li>
            ))}
          </ul>

          <div className={styles.actionRow}>
            <a
              href="/reports/saudi-real-estate-2027-outlook.pdf"
              download
              className={styles.primaryBtn}
            >
              Download PDF (Once Published)
            </a>
            <Link
              href="/intelligence/newsletter"
              className={styles.secondaryBtn}
            >
              Get Release Notification
            </Link>
          </div>
        </article>

        <article className={styles.card}>
          <div className={styles.cardTop}>
            <span className={styles.meta}>Editorial Standards</span>
            <span className={styles.statusBadge}>Mandatory Policy</span>
          </div>
          <h2 className={styles.cardTitle}>
            Methodology &amp; Source Verification
          </h2>
          <ul className={styles.list}>
            {RESEARCH_STANDARDS.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
        </article>
      </div>
    </>
  );
}
