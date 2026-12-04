"use client";

import Image from "next/image";
import styles from "@/app/(public)/styles/AssetCard.module.css";

interface AssetCardProps {
  title: string;
  location: string;
  status: "Live" | "Coming Soon";
  image: string;
}

export default function AssetCard({
  title,
  location,
  status,
  image,
}: AssetCardProps) {
  const isLive = status === "Live";

  return (
    <div className={styles.card}>
      <div className={styles.imageWrapper}>
        <Image
          src={image}
          alt={title}
          width={400}
          height={200}
          className={styles.image}
        />

        <span
          className={`${styles.badge} ${isLive ? styles.live : styles.soon}`}
        >
          {status}
        </span>
      </div>

      <div className={styles.content}>
        <h3 className={styles.title}>{title}</h3>

        <p className={styles.location}>{location}</p>

        <div className={styles.meta}>
          <span>Investment Infrastructure</span>
          <strong>Institutionally Configurable</strong>
        </div>

        <button className={styles.button} disabled={!isLive}>
          {isLive ? "Explore Opportunity" : "Coming Soon"}
        </button>
      </div>
    </div>
  );
}
