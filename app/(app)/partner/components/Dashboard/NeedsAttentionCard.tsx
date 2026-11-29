"use client";

import Link from "next/link";
import {
  FiShield,
  FiLayers,
  FiRepeat,
  FiArrowUpRight,
  FiCheckCircle,
  FiClock,
} from "react-icons/fi";
import styles from "./styles/NeedsAttentionCard.module.css";

interface Props {
  businessStatus: string | null;
  pendingComplianceCount: number;
  activeAssetsCount: number;
  jurisdiction?: string;
  currency?: string;
}

export default function NeedsAttentionCard({
  businessStatus,
  pendingComplianceCount,
  activeAssetsCount,
  jurisdiction = "SA",
  currency = "SAR",
}: Props) {
  const normalizedStatus = (businessStatus || "").toUpperCase();
  const isChecking = businessStatus === null;
  const isVerified =
    normalizedStatus === "VERIFIED" || normalizedStatus === "APPROVED";

  const verificationBadgeLabel = isChecking
    ? "SYNCING"
    : isVerified
      ? "VERIFIED"
      : normalizedStatus || "PENDING";

  const verificationTone = isChecking
    ? styles.toneNeutral
    : isVerified
      ? styles.toneSuccess
      : styles.toneWarning;

  const diligenceTone =
    pendingComplianceCount > 0 ? styles.toneWarning : styles.toneNeutral;

  return (
    <section className={styles.wrapper} aria-label="Institutional Action Queue">
      <div className={styles.topBar}>
        <div className={styles.headingGroup}>
          <span className={styles.eyebrow}>OPERATIONAL WORKBENCH</span>
          <h3 className={styles.heading}>Institutional Action Queue</h3>
        </div>
        <div className={styles.metaGroup}>
          <span className={styles.contextPill}>
            Jurisdiction: {jurisdiction.toUpperCase()}
          </span>
          <span className={styles.contextPill}>
            Currency: {currency.toUpperCase()}
          </span>
        </div>
      </div>

      <div className={styles.grid}>
        {/* 1. Organization & Compliance Verification */}
        <Link href="/partner/profile" className={styles.actionCard}>
          <div className={styles.cardHeader}>
            <div className={styles.iconBadge}>
              <FiShield size={18} />
            </div>
            <span className={`${styles.statusPill} ${verificationTone}`}>
              {isVerified && <FiCheckCircle size={12} />}
              {!isVerified && !isChecking && <FiClock size={12} />}
              {verificationBadgeLabel}
            </span>
          </div>

          <div className={styles.cardBody}>
            <h4 className={styles.cardTitle}>Organization &amp; Compliance</h4>
            <p className={styles.cardSubtitle}>
              {isChecking
                ? "Synchronizing institutional verification state..."
                : isVerified
                  ? "Entity credentials verified for institutional workflows."
                  : "Complete corporate & tax verification to unlock full issuance."}
            </p>
          </div>

          <div className={styles.cardFooter}>
            <span>Manage Entity &amp; Profile</span>
            <FiArrowUpRight size={15} className={styles.arrow} />
          </div>
        </Link>

        {/* 2. Assets & Due Diligence */}
        <Link href="/partner/assets" className={styles.actionCard}>
          <div className={styles.cardHeader}>
            <div className={styles.iconBadge}>
              <FiLayers size={18} />
            </div>
            <span className={`${styles.statusPill} ${diligenceTone}`}>
              {pendingComplianceCount > 0
                ? `${pendingComplianceCount} PENDING REVIEW`
                : "UP TO DATE"}
            </span>
          </div>

          <div className={styles.cardBody}>
            <h4 className={styles.cardTitle}>Assets &amp; Due Diligence</h4>
            <p className={styles.cardSubtitle}>
              {activeAssetsCount} active asset
              {activeAssetsCount === 1 ? "" : "s"} &middot;{" "}
              {pendingComplianceCount} item
              {pendingComplianceCount === 1 ? "" : "s"} awaiting review
            </p>
          </div>

          <div className={styles.cardFooter}>
            <span>Open Asset Workspace</span>
            <FiArrowUpRight size={15} className={styles.arrow} />
          </div>
        </Link>

        {/* 3. Settlements & Distributions */}
        <Link href="/partner/distribution" className={styles.actionCard}>
          <div className={styles.cardHeader}>
            <div className={styles.iconBadge}>
              <FiRepeat size={18} />
            </div>
            <span className={`${styles.statusPill} ${styles.toneInfo}`}>
              LEDGER &amp; PAYOUTS
            </span>
          </div>

          <div className={styles.cardBody}>
            <h4 className={styles.cardTitle}>
              Settlements &amp; Distributions
            </h4>
            <p className={styles.cardSubtitle}>
              Track subscription settlements, approvals, and investor yield
              distributions.
            </p>
          </div>

          <div className={styles.cardFooter}>
            <span>Review Distributions</span>
            <FiArrowUpRight size={15} className={styles.arrow} />
          </div>
        </Link>
      </div>
    </section>
  );
}
