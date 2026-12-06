"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import styles from "@/app/(public)/styles/AssetPreviewCard.module.css";
import { Layers, ArrowUpRight, ShieldCheck } from "lucide-react";

interface AssetPreviewCardProps {
  title: string;
  category: string;
  structureTag?: string;
  description: string;
  status: "Live" | "Illustrative";
  image?: string;
  href?: string;
}

export default function AssetPreviewCard({
  title,
  category,
  structureTag,
  description,
  status,
  image,
  href = "/#asset-classes",
}: AssetPreviewCardProps) {
  const isLive = status === "Live";
  const [imgSrc, setImgSrc] = useState<string>(image || "/slide2.png");

  return (
    <article className={styles.card}>
      <div className={styles.imageWrapper}>
        <Image
          src={imgSrc}
          alt={title}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1080px) 50vw, 33vw"
          className={styles.image}
          onError={() => setImgSrc("/slide2.png")}
        />

        <div className={styles.imageOverlay} />

        <span
          className={`${styles.badge} ${
            isLive ? styles.liveBadge : styles.soonBadge
          }`}
        >
          <span className={styles.badgeDot} />
          {isLive ? "Live Offering" : "Illustrative Asset Class"}
        </span>

        {structureTag && (
          <span className={styles.structurePill}>{structureTag}</span>
        )}
      </div>

      <div className={styles.content}>
        <div className={styles.categoryRow}>
          <Layers size={13} className={styles.categoryIcon} />
          <span>{category}</span>
        </div>

        <h3 className={styles.title}>{title}</h3>

        <p className={styles.description}>{description}</p>

        <div className={styles.metaCard}>
          <span className={styles.metaLabel}>Investment Infrastructure</span>
          <div className={styles.metaValueRow}>
            <ShieldCheck size={15} className={styles.metaIcon} />
            <strong>Institutionally Configurable</strong>
          </div>
        </div>

        {isLive ? (
          <Link href={href} className={styles.primaryButton}>
            <span>Explore Opportunity</span>
            <ArrowUpRight size={16} />
          </Link>
        ) : (
          <div className={styles.illustrativeFooter}>
            <span className={styles.statusIndicator}>
              <span className={styles.statusDot} />
              Institutional Evaluation
            </span>
            <span className={styles.protocolTag}>Illustrative Scope</span>
          </div>
        )}
      </div>
    </article>
  );
}
