"use client";

import styles from "./styles/DocumentsFilter.module.css";
import { Search } from "lucide-react";

interface Props {
  search: string;
  onSearchChange: (value: string) => void;
  typeFilter: string;
  onTypeChange: (value: string) => void;
  statusFilter?: string;
  onStatusChange?: (value: string) => void;
  assetFilter?: string;
  onAssetChange?: (value: string) => void;
  assetOptions?: string[];
}

export default function DocumentsFilter({
  search,
  onSearchChange,
  typeFilter,
  onTypeChange,
  statusFilter = "",
  onStatusChange,
  assetFilter = "",
  onAssetChange,
  assetOptions = [],
}: Props) {
  return (
    <div className={styles.filterWrapper}>
      <div className={styles.searchWrapper}>
        <Search size={16} className={styles.searchIcon} />
        <input
          type="text"
          placeholder="Search documents by title or asset..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className={styles.searchInput}
        />
      </div>

      {onAssetChange && assetOptions.length > 0 && (
        <div className={styles.selectWrapper}>
          <select
            value={assetFilter}
            onChange={(e) => onAssetChange(e.target.value)}
            className={styles.typeSelect}
          >
            <option value="">All Assets</option>
            {assetOptions.map((asset) => (
              <option key={asset} value={asset}>
                {asset}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className={styles.selectWrapper}>
        <select
          value={typeFilter}
          onChange={(e) => onTypeChange(e.target.value)}
          className={styles.typeSelect}
        >
          <option value="">All Document Categories</option>
          <option value="Agreement">Agreement</option>
          <option value="Report">Report</option>
          <option value="Certificate">Certificate</option>
        </select>
      </div>

      {onStatusChange && (
        <div className={styles.selectWrapper}>
          <select
            value={statusFilter}
            onChange={(e) => onStatusChange(e.target.value)}
            className={styles.typeSelect}
          >
            <option value="">All Compliance Statuses</option>
            <option value="Approved">Approved</option>
            <option value="Submitted">Submitted</option>
            <option value="Pending">Pending</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>
      )}
    </div>
  );
}
