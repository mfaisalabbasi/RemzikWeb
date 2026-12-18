import styles from "@/app/(app)/partner/styles/AssetList.module.css";
import AssetCard, { LegacyAssetItem } from "./AssetCard";

const PLACEHOLDER_ASSETS: LegacyAssetItem[] = [
  { id: "1", name: "Luxury Apartment", status: "Approved", value: 500_000 },
  { id: "2", name: "Office Space", status: "Pending", value: 350_000 },
  { id: "3", name: "Retail Shop", status: "Approved", value: 200_000 },
];

export default function AssetList({
  items = PLACEHOLDER_ASSETS,
}: {
  items?: LegacyAssetItem[];
}) {
  return (
    <section className={styles.section}>
      <h1 className={styles.heading}>My Assets</h1>
      <div className={styles.grid}>
        {items.map((asset) => (
          <AssetCard key={asset.id} asset={asset} />
        ))}
      </div>
    </section>
  );
}
