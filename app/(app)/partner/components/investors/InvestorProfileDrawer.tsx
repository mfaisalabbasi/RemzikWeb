"use client";

import styles from "./styles/Drawer.module.css";
import { X } from "lucide-react";

interface InvestorDetail {
  id?: string;
  investorId?: string;
  name: string;
  email?: string;
  walletAddress?: string;
  asset: string;
  productId?: string | null;
  trancheName?: string | null;
  currency?: string;
  invested: number;
  units?: number | string;
  ownership: string;
  kycStatus?: string;
  settlementMode?: string;
  status: string;
}

interface Props {
  investor: InvestorDetail | null;
  open: boolean;
  onClose: () => void;
  defaultCurrency?: string;
}

export default function InvestorDetailDrawer({
  investor,
  open,
  onClose,
  defaultCurrency = "SAR",
}: Props) {
  if (!investor) return null;

  const curr = investor.currency || defaultCurrency;
  const statusKey = String(investor.status || "active").toLowerCase();

  return (
    <>
      {open && <div className={styles.backdrop} onClick={onClose} />}

      <aside className={`${styles.drawer} ${open ? styles.open : ""}`}>
        <div className={styles.header}>
          <div>
            <h3>{investor.name}</h3>
            <span className={styles.drawerSub}>
              {investor.email || "Institutional Participant Record"}
            </span>
          </div>
          <button className={styles.closeBtn} onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className={styles.body}>
          <div className={styles.section}>
            <span className={styles.label}>Underlying Asset</span>
            <p className={styles.val}>{investor.asset}</p>
          </div>

          <div className={styles.section}>
            <span className={styles.label}>Investment Product / Tranche</span>
            <p className={styles.val}>
              {investor.trancheName || "Standard Tranche"}
              {investor.productId ? ` (${investor.productId})` : ""}
            </p>
          </div>

          <div className={styles.section}>
            <span className={styles.label}>Invested Principal</span>
            <p className={styles.monoVal}>
              {curr} {Number(investor.invested || 0).toLocaleString()}
            </p>
          </div>

          <div className={styles.section}>
            <span className={styles.label}>Protocol Ownership Share</span>
            <p className={styles.monoVal}>
              {investor.ownership}
              {investor.units ? ` (${investor.units} units)` : ""}
            </p>
          </div>

          <div className={styles.section}>
            <span className={styles.label}>KYC & Eligibility Status</span>
            <p className={styles.val}>{investor.kycStatus || "VERIFIED"}</p>
          </div>

          {investor.settlementMode ? (
            <div className={styles.section}>
              <span className={styles.label}>Settlement Mode</span>
              <p className={styles.val}>{investor.settlementMode}</p>
            </div>
          ) : null}

          {investor.walletAddress ? (
            <div className={styles.section}>
              <span className={styles.label}>Registered Wallet</span>
              <p className={styles.monoVal}>{investor.walletAddress}</p>
            </div>
          ) : null}

          <div className={styles.section}>
            <span className={styles.label}>Participation Status</span>
            <span className={`${styles.statusPill} ${styles[statusKey] || ""}`}>
              {investor.status}
            </span>
          </div>
        </div>
      </aside>
    </>
  );
}
