"use client";

import styles from "./styles/FundingFilter.module.css";
import { Search } from "lucide-react";

export interface TrancheOption {
  id: string;
  label: string;
}

interface Props {
  search: string;
  onSearchChange: (value: string) => void;
  stageFilter: string;
  onStageChange: (value: string) => void;
  trancheFilter: string;
  onTrancheChange: (value: string) => void;
  trancheOptions: TrancheOption[];
}

export default function FundingFilter({
  search,
  onSearchChange,
  stageFilter,
  onStageChange,
  trancheFilter,
  onTrancheChange,
  trancheOptions,
}: Props) {
  return (
    <div className={styles.filterWrapper}>
      <div className={styles.searchWrapper}>
        <Search size={16} className={styles.searchIcon} />
        <input
          type="text"
          placeholder="Search by asset or tranche..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className={styles.searchInput}
        />
      </div>

      <div className={styles.selectWrapper}>
        <select
          value={trancheFilter}
          onChange={(e) => onTrancheChange(e.target.value)}
          className={styles.stageSelect}
        >
          <option value="ALL">All Tranches</option>
          {trancheOptions.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      <div className={styles.selectWrapper}>
        <select
          value={stageFilter}
          onChange={(e) => onStageChange(e.target.value)}
          className={styles.stageSelect}
        >
          <option value="">All Lifecycle Stages</option>
          <option value="Funding">Funding Active</option>
          <option value="Approved">Approved</option>
          <option value="Completed">Completed</option>
        </select>
      </div>
    </div>
  );
}
