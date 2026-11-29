"use client";

import styles from "./styles/InvestorLifecycle.module.css";
import { Check } from "lucide-react";

interface InvestorLifecycleProps {
  investor: {
    name?: string;
    asset?: string;
    trancheName?: string | null;
    kycStatus?: string;
    status?: string;
  };
}

const steps = ["Eligible / Joined", "Subscribed", "Active Holding", "Exited"];

function resolveStepIndex(status?: string, kycStatus?: string): number {
  const s = String(status || "").toUpperCase();
  const k = String(kycStatus || "").toUpperCase();

  if (s === "EXITED" || s === "REDEEMED" || s === "CLOSED") return 3;
  if (
    s === "ACTIVE" ||
    s === "CONFIRMED" ||
    s === "SETTLED" ||
    s === "COMPLETED"
  )
    return 2;
  if (
    s === "FUNDED" ||
    s === "ALLOCATED" ||
    s === "PENDING" ||
    s === "PROCESSING"
  )
    return 1;
  if (k === "VERIFIED" || k === "APPROVED" || s === "JOINED") return 0;
  return 0;
}

export default function InvestorLifecycle({
  investor,
}: InvestorLifecycleProps) {
  const activeStep = resolveStepIndex(investor.status, investor.kycStatus);
  const rawStatus = String(investor.status || "PENDING").toUpperCase();
  const isPendingSettlement =
    rawStatus === "PENDING" || rawStatus === "PROCESSING";

  return (
    <div className={styles.stripWrapper}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 8,
        }}
      >
        <div className={styles.stripTitle}>
          Investor Lifecycle:{" "}
          <strong style={{ color: "#0f172a" }}>
            {investor.name || "Investor"}
          </strong>
          {investor.trancheName ? (
            <span style={{ color: "#059669", marginLeft: 8, fontWeight: 600 }}>
              • {investor.trancheName}
            </span>
          ) : null}
        </div>
        <span style={{ fontSize: 12, color: "#64748b" }}>
          {isPendingSettlement
            ? "Subscription / settlement in progress (not yet confirmed)"
            : `Current Status: ${investor.status || "Active"}`}
        </span>
      </div>

      <div className={styles.stepsRow}>
        {steps.map((step, i) => (
          <div key={step} className={styles.stepContainer}>
            <div
              className={`${styles.circle} ${i <= activeStep ? styles.completed : ""}`}
            >
              {i < activeStep ? <Check size={14} /> : i + 1}
            </div>
            <span
              className={`${styles.label} ${
                i === activeStep ? styles.activeLabel : ""
              }`}
            >
              {step}
            </span>
            {i < steps.length - 1 && (
              <div
                className={`${styles.line} ${
                  i < activeStep ? styles.activeLine : ""
                }`}
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
