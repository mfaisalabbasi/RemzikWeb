import styles from "@/app/(app)/partner/styles/AssetCard.module.css";
import Link from "next/link";

export interface LegacyAssetItem {
  id: string | number;
  name: string;
  status: string;
  value: string | number;
}

interface Props {
  asset: LegacyAssetItem;
}

export default function AssetCard({ asset }: Props) {
  const formattedValue =
    typeof asset.value === "number"
      ? `SAR ${asset.value.toLocaleString()}`
      : asset.value;

  return (
    <div className={styles.card}>
      <h2 className={styles.name}>{asset.name}</h2>
      <p className={styles.status}>Status: {asset.status}</p>
      <p className={styles.value}>Value: {formattedValue}</p>
      <Link
        href={`/partner/assets/${encodeURIComponent(String(asset.id))}`}
        className={styles.link}
      >
        View / Edit
      </Link>
    </div>
  );
}
