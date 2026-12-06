"use client";

import styles from "@/app/(public)/styles/ShariahCard.module.css";
import { ShieldCheck, Scale, FileText, CheckCircle2 } from "lucide-react";

interface ShariahCardProps {
  title: string;
  desc: string;
  tag?: string;
  index: number;
}

const ICONS = [ShieldCheck, Scale, FileText, CheckCircle2];

export default function ShariahCard({
  title,
  desc,
  tag,
  index,
}: ShariahCardProps) {
  const IconComponent = ICONS[index % ICONS.length] || ShieldCheck;

  return (
    <article className={styles.card} role="listitem">
      <div className={styles.cardTopAccent} />

      <div className={styles.cardHeader}>
        <div className={styles.iconBox}>
          <IconComponent size={20} strokeWidth={2.1} />
        </div>

        <span className={styles.pillarNumber}>0{index + 1}</span>
      </div>

      <div className={styles.cardBody}>
        {tag && <span className={styles.pillarTag}>{tag}</span>}
        <h3 className={styles.title}>{title}</h3>
        <p className={styles.desc}>{desc}</p>
      </div>
    </article>
  );
}
