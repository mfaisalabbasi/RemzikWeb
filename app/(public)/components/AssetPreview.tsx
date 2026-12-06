"use client";

import AssetPreviewCard from "@/app/(public)/components/AssetPreviewCard";
import styles from "@/app/(public)/styles/AssetsPreview.module.css";
import { Layers } from "lucide-react";

export interface AssetPreviewItem {
  title: string;
  category: string;
  structureTag: string;
  description: string;
  status: "Illustrative" | "Live";
  image: string;
  href?: string;
}

const assets: AssetPreviewItem[] = [
  {
    title: "Residential Real Estate",
    category: "Residential Properties",
    structureTag: "Multi-Family & Urban Developments",
    description:
      "Residential property opportunities submitted by asset owners and developers for institutional evaluation and potential investment structuring.",
    status: "Illustrative",
    image: "/assets/dubai.jpg",
  },
  {
    title: "Commercial Real Estate",
    category: "Commercial Properties",
    structureTag: "Grade-A Office & Retail Assets",
    description:
      "Commercial property opportunities supported by institutional due diligence, investment product configuration and ongoing administration.",
    status: "Illustrative",
    image: "/assets/riyadh.jpg",
  },
  {
    title: "Logistics & Industrial",
    category: "Industrial Properties",
    structureTag: "Warehousing & Supply-Chain Hubs",
    description:
      "Logistics and industrial real-estate opportunities that can be evaluated and structured through participating investment institutions.",
    status: "Illustrative",
    image: "/assets/karachi.jpg",
  },
];

export default function AssetsPreview() {
  return (
    <section
      className={styles.section}
      id="asset-classes"
      aria-labelledby="asset-classes-heading"
    >
      <div className={styles.header}>
        <div className={styles.complianceBadge}>
          <span className={styles.pulseDot} />
          <Layers size={13} />
          <span>Initial Focus: Real Estate</span>
        </div>

        <h2 id="asset-classes-heading" className={styles.heading}>
          Built for Real Estate, Designed for Multi-Asset Expansion
        </h2>

        <p className={styles.subheading}>
          Remzic launches with institutional real estate workflows across
          residential, commercial, and industrial properties, with modular
          infrastructure designed to support additional real-world asset classes
          over time.
        </p>
      </div>

      <div className={styles.grid}>
        {assets.map((asset) => (
          <AssetPreviewCard key={asset.title} {...asset} />
        ))}
      </div>
    </section>
  );
}
