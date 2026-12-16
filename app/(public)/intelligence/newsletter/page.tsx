"use client";

import { useState } from "react";
import styles from "@/app/(public)/styles/Intelligence.module.css";
import Alert from "@/app/integrations/Alert/Alert";
import { subscribeIntelligenceNewsletter } from "@/app/integrations/api/intelligence";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function NewsletterPage() {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("Asset / Fund Management");
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) {
      setError("Please enter a valid work email address.");
      return;
    }
    if (!consent) {
      setError(
        "Please confirm consent to receive biweekly research dispatches.",
      );
      return;
    }

    setSubmitting(true);
    try {
      await subscribeIntelligenceNewsletter({
        email: normalizedEmail,
        organization: role,
      });
      setSubmitted(true);
      setSuccess(
        `Subscribed ${normalizedEmail} to Remzik Intelligence dispatches.`,
      );
    } catch (err: any) {
      setError(err?.message || "Subscription failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <section className={styles.heroBlock}>
        <p className={styles.eyebrow}>Direct Dispatch · Every Two Weeks</p>
        <h1 className={styles.heading}>Remzik Intelligence Newsletter</h1>
        <p className={styles.lead}>
          One concise email every two weeks covering new research releases,
          regulatory developments, workflow analyses, and interview summaries.
        </p>
      </section>

      {error && (
        <div style={{ marginBottom: "1rem" }}>
          <Alert type="error" message={error} onClose={() => setError("")} />
        </div>
      )}

      {success && (
        <div style={{ marginBottom: "1rem" }}>
          <Alert
            type="success"
            message={success}
            onClose={() => setSuccess("")}
          />
        </div>
      )}

      <div className={styles.grid}>
        <article className={styles.card}>
          <div className={styles.cardTop}>
            <span className={styles.meta}>Subscription</span>
            <span className={styles.statusBadge}>Biweekly</span>
          </div>
          <h2 className={styles.cardTitle}>Subscribe to Research Dispatches</h2>

          {submitted ? (
            <div className={styles.noticeBox}>
              Subscription confirmed for <strong>{email.trim()}</strong> ({role}
              ). You will receive biweekly dispatches with a one-click
              unsubscribe option.
            </div>
          ) : (
            <form noValidate onSubmit={handleSubmit} className={styles.form}>
              <div className={styles.fieldGroup}>
                <label htmlFor="ri-email" className={styles.label}>
                  Work Email *
                </label>
                <input
                  id="ri-email"
                  type="email"
                  placeholder="name@organization.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={styles.input}
                />
              </div>

              <div className={styles.fieldGroup}>
                <label htmlFor="ri-role" className={styles.label}>
                  Primary Focus
                </label>
                <select
                  id="ri-role"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className={styles.select}
                >
                  <option>Asset / Fund Management</option>
                  <option>Real Estate Investment &amp; Development</option>
                  <option>Legal, Regulatory &amp; Compliance</option>
                  <option>Islamic Finance &amp; Shariah Governance</option>
                  <option>Fintech &amp; Infrastructure</option>
                  <option>Research &amp; Policy</option>
                </select>
              </div>

              <label className={styles.checkboxRow}>
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                />
                <span>
                  I consent to receive biweekly educational research emails from
                  Remzik Intelligence. Every dispatch includes an immediate
                  unsubscribe link.
                </span>
              </label>

              <button
                type="submit"
                disabled={submitting}
                className={styles.primaryBtn}
              >
                {submitting ? "Subscribing..." : "Request Subscription"}
              </button>
            </form>
          )}
        </article>

        <article className={styles.card}>
          <div className={styles.cardTop}>
            <span className={styles.meta}>What Each Issue Contains</span>
            <span className={styles.statusBadge}>Zero Hype</span>
          </div>
          <h2 className={styles.cardTitle}>Dispatch Structure</h2>
          <ul className={styles.list}>
            <li>Summary of the latest research note or report section</li>
            <li>Verified regulatory or market developments with dates</li>
            <li>Key takeaway from recent practitioner conversations</li>
            <li>Link to the accompanying educational video walkthrough</li>
          </ul>
        </article>
      </div>
    </>
  );
}
