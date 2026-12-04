"use client";

import styles from "@/app/(public)/styles/About.module.css";
import {
  Building2,
  ShieldCheck,
  Scale,
  Compass,
  CheckCircle2,
  Layers,
} from "lucide-react";

interface Fact {
  code: string;
  title: string;
  text: string;
  Icon: React.ComponentType<{ size?: number; strokeWidth?: number }>;
}

const facts: Fact[] = [
  {
    code: "01",
    title: "Core Focus",
    text: "Real-world asset investment infrastructure, starting with real estate",
    Icon: Building2,
  },
  {
    code: "02",
    title: "Business Model",
    text: "Institutional-led platform connecting asset owners, institutions and investors",
    Icon: ShieldCheck,
  },
  {
    code: "03",
    title: "Governance",
    text: "Shariah-conscious investment structures supported by product-level review",
    Icon: Scale,
  },
  {
    code: "04",
    title: "Technology",
    text: "Integrated investment workflows and blockchain-based ownership infrastructure",
    Icon: Compass,
  },
];

export default function AboutRemzic() {
  return (
    <section
      className={styles.section}
      id="about"
      aria-labelledby="about-remzic-heading"
    >
      <div className={styles.container}>
        <div className={styles.header}>
          <div className={styles.badge}>
            <span className={styles.pulseDot} />
            <Layers size={13} />
            <span>Institutional Investment Infrastructure</span>
          </div>

          <h2 id="about-remzic-heading" className={styles.title}>
            About Remzic Protocol
          </h2>
        </div>

        <div className={styles.layout}>
          {/* Main Description */}
          <div className={styles.mainTextCard}>
            <div className={styles.cardEyebrow}>
              <span>Protocol Architecture &amp; Mandate</span>
            </div>

            <div className={styles.paragraphs}>
              <p className={styles.paragraph}>
                Remzic Protocol is a global-first, Shariah-conscious real-asset
                investment and tokenization platform connecting real-world asset
                opportunities, authorized financial institutions and eligible
                investors through integrated digital investment infrastructure
                and blockchain-based ownership technology.
              </p>

              <p className={styles.paragraph}>
                Our platform provides institutions with digital infrastructure
                to onboard assets, evaluate opportunities, configure investment
                products, manage investors, process transactions and oversee
                investment administration. Eligible investors can participate
                through appropriate institutional and regulatory arrangements.
              </p>

              <p className={styles.paragraph}>
                By bringing institutional investment workflows and blockchain
                technology together, Remzic supports more transparent, connected
                and efficient management of the real-asset investment lifecycle.
              </p>
            </div>

            <div className={styles.trustBadgeRow}>
              <div className={styles.trustItem}>
                <CheckCircle2 size={16} />
                <span>Institutional Workflows</span>
              </div>

              <div className={styles.trustItem}>
                <CheckCircle2 size={16} />
                <span>Blockchain Integration</span>
              </div>
            </div>
          </div>

          {/* Key Pillars Grid */}
          <div className={styles.sidePillars}>
            {facts.map((fact) => {
              const IconComponent = fact.Icon;
              return (
                <article className={styles.factCard} key={fact.code}>
                  <div className={styles.cardTopAccent} />
                  <div className={styles.factHeader}>
                    <div className={styles.iconBox}>
                      <IconComponent size={18} strokeWidth={2.1} />
                    </div>
                    <span className={styles.factCode}>{fact.code}</span>
                  </div>

                  <div className={styles.factBody}>
                    <span className={styles.factTitle}>{fact.title}</span>
                    <p className={styles.factText}>{fact.text}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* Closing Statement */}
        <div className={styles.statement} role="note">
          <div className={styles.statementIcon}>
            <CheckCircle2 size={20} />
          </div>

          <div className={styles.statementBody}>
            <span className={styles.statementLabel}>
              Global Infrastructure Vision
            </span>
            <p className={styles.statementText}>
              Remzic is building globally adaptable digital infrastructure for
              real-asset investment, connecting asset owners, financial
              institutions and investors through integrated technology,
              institutional governance and blockchain-based ownership systems.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
