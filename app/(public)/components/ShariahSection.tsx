"use client";

import ShariahCard from "./ShariahCard";
import styles from "@/app/(public)/styles/ShariahSection.module.css";
import { Scale, ShieldCheck } from "lucide-react";

const principles = [
  {
    tag: "Pillar 01 • Structuring",
    title: "Interest-Free Structures",
    desc: "Investment products can be structured around Shariah-compliant financing and commercial arrangements, avoiding prohibited interest-based transactions.",
  },
  {
    tag: "Pillar 02 • Backing",
    title: "Real Asset Backing",
    desc: "Investment products are linked to underlying real-world assets, with ownership rights and economic interests defined by their respective legal structures.",
  },
  {
    tag: "Pillar 03 • Disclosure",
    title: "Contractual Transparency",
    desc: "Clear investment documentation, defined contractual rights, transparent fee structures and traceable transaction records support informed participation.",
  },
  {
    tag: "Pillar 04 • Screening",
    title: "Permissible Asset Activities",
    desc: "Underlying assets and their associated activities are subject to screening and product-level Shariah review to assess their permissibility.",
  },
];

export default function ShariahSection() {
  return (
    <section
      className={styles.section}
      id="compliance"
      aria-labelledby="shariah-heading"
    >
      <div className={styles.container}>
        <div className={styles.header}>
          <div className={styles.badge}>
            <span className={styles.pulseDot} />
            <Scale size={13} />
            <span>Shariah Principles &amp; Governance</span>
          </div>

          <h2 id="shariah-heading" className={styles.title}>
            Building on Principles of Islamic Finance
          </h2>

          <p className={styles.subtitle}>
            Remzic supports Shariah-conscious real-asset investment through
            transparent digital infrastructure, clear contractual structures and
            product-level Shariah review by qualified advisers and participating
            institutions.
          </p>
        </div>

        <div className={styles.grid} role="list">
          {principles.map((item, index) => (
            <ShariahCard
              key={item.title}
              index={index}
              tag={item.tag}
              title={item.title}
              desc={item.desc}
            />
          ))}
        </div>

        <div className={styles.footer} role="note">
          <div className={styles.footerIcon}>
            <ShieldCheck size={20} />
          </div>

          <div className={styles.footerBody}>
            <span className={styles.footerLabel}>
              Product-Level Shariah Governance
            </span>
            <p className={styles.footerText}>
              Shariah governance is addressed at the investment product level
              through qualified review, appropriate documentation and ongoing
              governance processes. Remzic provides the technology
              infrastructure supporting these workflows.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
