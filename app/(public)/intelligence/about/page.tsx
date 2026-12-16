"use client";

import { useState } from "react";
import styles from "@/app/(public)/styles/Intelligence.module.css";
import Alert from "@/app/integrations/Alert/Alert";

function validateEarlyAccessForm(values: {
  name: string;
  organization: string;
  role: string;
  workflowFocus: string;
}): string | null {
  if (values.name.length < 2) {
    return "Please enter your full name (at least 2 characters).";
  }
  if (values.organization.length < 2) {
    return "Please enter your organization name (at least 2 characters).";
  }
  if (values.role.length < 2) {
    return "Please specify your role or title.";
  }
  if (values.workflowFocus && values.workflowFocus.length < 10) {
    return "Please provide at least 10 characters describing your workflow or evaluation focus.";
  }
  return null;
}

export default function AboutIntelligencePage() {
  const [name, setName] = useState("");
  const [organization, setOrganization] = useState("");
  const [role, setRole] = useState("");
  const [workflowFocus, setWorkflowFocus] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    const trimmed = {
      name: name.trim(),
      organization: organization.trim(),
      role: role.trim(),
      workflowFocus: workflowFocus.trim(),
    };

    const validationError = validateEarlyAccessForm(trimmed);
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitted(true);
    setSuccess(
      `Sandbox walkthrough request recorded for ${trimmed.name} (${trimmed.organization}).`,
    );
  }

  return (
    <>
      <section className={styles.heroBlock}>
        <p className={styles.eyebrow}>About Remzik Intelligence</p>
        <h1 className={styles.heading}>
          Research Function Within Remzik Protocol
        </h1>
        <p className={styles.lead}>
          Remzik Intelligence is not a separate startup, investment fund,
          licensed research firm, or Shariah certification body. It is the
          research, education, and industry-relations initiative of Remzik
          Protocol, starting in Saudi Arabia with a global scope.
        </p>
      </section>

      <div className={styles.grid}>
        <article className={styles.card}>
          <div className={styles.cardTop}>
            <span className={styles.meta}>Practitioner Network</span>
            <span className={styles.statusBadge}>10–20 Professionals</span>
          </div>
          <h2 className={styles.cardTitle}>
            Remzik Founding Circle — The Future of Institutional RWA
            Infrastructure
          </h2>
          <p className={styles.cardText}>
            A small learning and feedback circle connecting asset managers, real
            estate operators, Islamic finance specialists, legal professionals,
            and infrastructure builders for private discussions and research
            review. It is not an investment fund or equity arrangement.
          </p>
        </article>

        <article className={styles.card}>
          <div className={styles.cardTop}>
            <span className={styles.meta}>Product Evaluation</span>
            <span className={styles.statusBadge}>Initial Target: 3 Firms</span>
          </div>
          <h2 className={styles.cardTitle}>
            Institutional Early Access Programme
          </h2>
          <p className={styles.cardText}>
            Selected organizations can schedule a 15–20 minute walkthrough of
            the isolated sandbox environment and discuss workflow discovery or
            design-partner evaluation subject to agreed scope and legal review.
          </p>

          {error && (
            <div style={{ marginTop: "0.75rem" }}>
              <Alert
                type="error"
                message={error}
                onClose={() => setError("")}
              />
            </div>
          )}

          {success && (
            <div style={{ marginTop: "0.75rem" }}>
              <Alert
                type="success"
                message={success}
                onClose={() => setSuccess("")}
              />
            </div>
          )}

          {submitted ? (
            <div className={styles.noticeBox}>
              Request captured locally for <strong>{name}</strong> (
              {organization}). Wire this form submission to your backend
              endpoint to persist evaluation inquiries.
            </div>
          ) : (
            <form noValidate onSubmit={handleSubmit} className={styles.form}>
              <div className={styles.fieldGroup}>
                <label htmlFor="ea-name" className={styles.label}>
                  Full Name *
                </label>
                <input
                  id="ea-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={styles.input}
                />
              </div>

              <div className={styles.fieldGroup}>
                <label htmlFor="ea-org" className={styles.label}>
                  Organization *
                </label>
                <input
                  id="ea-org"
                  type="text"
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  className={styles.input}
                />
              </div>

              <div className={styles.fieldGroup}>
                <label htmlFor="ea-role" className={styles.label}>
                  Role / Title *
                </label>
                <input
                  id="ea-role"
                  type="text"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className={styles.input}
                />
              </div>

              <div className={styles.fieldGroup}>
                <label htmlFor="ea-focus" className={styles.label}>
                  Workflow or Evaluation Topic
                </label>
                <textarea
                  id="ea-focus"
                  rows={3}
                  placeholder="Asset onboarding, tranche administration, reporting, or interview participation"
                  value={workflowFocus}
                  onChange={(e) => setWorkflowFocus(e.target.value)}
                  className={styles.textarea}
                />
              </div>

              <button type="submit" className={styles.primaryBtn}>
                Request Sandbox Walkthrough
              </button>
            </form>
          )}
        </article>
      </div>
    </>
  );
}
