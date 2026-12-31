import type { Metadata } from "next";
import styles from "@/app/(public)/styles/Intelligence.module.css";

export const metadata: Metadata = {
  title: "Educational Videos & Sandbox Walkthrough",
  description:
    "Structured video explanations and isolated sandbox product demonstrations of institutional real estate and RWA workflows.",
  alternates: {
    canonical: "/intelligence/videos",
  },
};

const DEMO_STEPS = [
  "1. Asset onboarding",
  "2. Organization setup",
  "3. Team members and role permissions",
  "4. Investment structure",
  "5. Tranche creation",
  "6. Investor records",
  "7. Investment workflows",
  "8. Tokenization workflow demonstration",
  "9. Reporting and administration",
  "10. Relevant audit history",
];

const VIDEO_TRACKS = [
  {
    meta: "Weekly Series · 5–8 Min",
    status: "YouTube",
    title: "Institutional Workflow Walkthroughs",
    summary:
      "Concise visual explainers translating regulatory standards, investment structures, and operational bottlenecks into clear diagrams.",
  },
  {
    meta: "Short-Form Clips · 45–60 Sec",
    status: "LinkedIn & Shorts",
    title: "Practitioner Highlights",
    summary:
      "Single-point clips extracted from weekly walkthroughs and Remzic Conversations interviews.",
  },
];

export default function VideosPage() {
  return (
    <>
      <section className={styles.heroBlock}>
        <p className={styles.eyebrow}>Media Desk · Video Briefings</p>
        <h1 className={styles.heading}>
          Educational Videos &amp; Sandbox Walkthrough
        </h1>
        <p className={styles.lead}>
          Structured video explanations and isolated product demonstrations
          built around clearly labeled fictional datasets.
        </p>
      </section>

      <div className={styles.stack}>
        <article className={styles.card}>
          <div className={styles.cardTop}>
            <span className={styles.meta}>
              Product Demonstration · 3–5 Min Video / 15–20 Min Live
            </span>
            <span className={styles.statusBadge}>Fictional Example</span>
          </div>
          <h2 className={styles.cardTitle}>
            Riyadh Commercial Property — Fictional Example
          </h2>
          <p className={styles.cardText}>
            All property figures, entities, investor records, and workflow
            events shown in this sandbox walkthrough are strictly fictional and
            do not represent real assets, offerings, returns, or transactions.
          </p>
          <ul className={styles.list}>
            {DEMO_STEPS.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ul>
        </article>

        <div className={styles.grid}>
          {VIDEO_TRACKS.map((track) => (
            <article key={track.title} className={styles.card}>
              <div className={styles.cardTop}>
                <span className={styles.meta}>{track.meta}</span>
                <span className={styles.statusBadge}>{track.status}</span>
              </div>
              <h2 className={styles.cardTitle}>{track.title}</h2>
              <p className={styles.cardText}>{track.summary}</p>
            </article>
          ))}
        </div>
      </div>
    </>
  );
}
