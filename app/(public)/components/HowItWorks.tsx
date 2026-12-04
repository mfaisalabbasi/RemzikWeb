"use client";

import { useState } from "react";
import styles from "@/app/(public)/styles/HowItWorks.module.css";
import {
  Search,
  ShieldCheck,
  Coins,
  TrendingUp,
  ArrowUpRight,
} from "lucide-react";

const steps = [
  {
    number: "01",
    stageLabel: "Stage 01 • Origination",
    title: "Asset Onboarding",
    desc: "Asset owners and developers submit real-world asset opportunities, documentation and relevant information through the Remzic platform.",
    meta: "Due Diligence & Data Room",
    Icon: Search,
  },
  {
    number: "02",
    stageLabel: "Stage 02 • Governance",
    title: "Institutional Evaluation",
    desc: "Participating investment institutions evaluate assets, conduct due diligence and structure investment products, including applicable legal and Shariah reviews.",
    meta: "Legal & Shariah Alignment",
    Icon: ShieldCheck,
  },
  {
    number: "03",
    stageLabel: "Stage 03 • Execution",
    title: "Digital Investment",
    desc: "Institutions configure investment products on Remzic, enabling eligible investors to participate through authorized arrangements, with blockchain-based tokenization where appropriate.",
    meta: "Authorized Allocation & Settlement",
    Icon: Coins,
  },
  {
    number: "04",
    stageLabel: "Stage 04 • Lifecycle",
    title: "Investment Administration",
    desc: "Remzic supports investment operations through digital ownership records, transaction management, portfolio visibility, distributions, reconciliation and reporting.",
    meta: "Yield, Audit & Reporting",
    Icon: TrendingUp,
  },
];

export default function HowItWorks() {
  const [activeIndex, setActiveIndex] = useState<number>(0);

  return (
    <section
      className={styles.section}
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
    >
      <div className={styles.header}>
        <div className={styles.complianceBadge}>
          <span className={styles.pulseDot} />
          <span>Institutional Investment Lifecycle</span>
        </div>

        <h2 id="how-it-works-heading" className={styles.heading}>
          How Remzic Protocol Works
        </h2>

        <p className={styles.subheading}>
          An integrated digital infrastructure connecting asset opportunities,
          investment institutions and eligible investors across the real-asset
          investment lifecycle.
        </p>
      </div>

      <div className={styles.timelineWrapper}>
        <div className={styles.timelineLine} aria-hidden="true" />

        <div className={styles.timeline} role="list">
          {steps.map((step, index) => {
            const IconComponent = step.Icon;
            const isActive = activeIndex === index;

            return (
              <article
                key={step.number}
                role="listitem"
                tabIndex={0}
                onMouseEnter={() => setActiveIndex(index)}
                onFocus={() => setActiveIndex(index)}
                onClick={() => setActiveIndex(index)}
                className={`${styles.stepCard} ${
                  isActive ? styles.stepCardActive : ""
                }`}
              >
                <div className={styles.cardTopAccent} />

                <div className={styles.cardHeader}>
                  <div className={styles.iconBox}>
                    <IconComponent size={20} strokeWidth={2.1} />
                  </div>

                  <span className={styles.stepNumber}>{step.number}</span>
                </div>

                <div className={styles.cardBody}>
                  <span className={styles.stageTag}>{step.stageLabel}</span>
                  <h3 className={styles.stepTitle}>{step.title}</h3>
                  <p className={styles.stepDesc}>{step.desc}</p>
                </div>

                <div className={styles.cardFooter}>
                  <span className={styles.stepMeta}>{step.meta}</span>
                  <ArrowUpRight size={15} className={styles.arrowIcon} />
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
