"use client";

import styles from "@/app/(app)/investor/styles/Topbar.module.css";
import { FiBell, FiMenu, FiLogOut, FiUser, FiRepeat } from "react-icons/fi";
import Image from "next/image";
import Logo from "@/public/finalrem.png";
import Link from "next/link";

interface PartnerTopbarProps {
  onMenuClick: () => void;
  onLogout?: () => void;
  username?: string;
  notificationsCount?: number;
  canSwitchToInvestor?: boolean;
  onSwitchToInvestor?: () => void;
}

export default function PartnerTopbar({
  onMenuClick,
  onLogout,
  username,
  notificationsCount = 0,
  canSwitchToInvestor = false,
  onSwitchToInvestor,
}: PartnerTopbarProps) {
  return (
    <header className={styles.topbar}>
      <div className={styles.leftSection}>
        <button
          className={styles.menuBtn}
          onClick={onMenuClick}
          aria-label="Open menu"
        >
          <FiMenu size={20} />
        </button>

        <div className={styles.brand}>
          <Image
            src={Logo}
            alt="Remzik Protocol"
            width={118}
            height={24}
            priority
            loading="eager"
            className={styles.logoImg}
          />
        </div>
      </div>

      <div className={styles.rightSection}>
        {canSwitchToInvestor && onSwitchToInvestor && (
          <button
            type="button"
            onClick={onSwitchToInvestor}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "6px 10px",
              borderRadius: 8,
              border: "1px solid rgba(5, 150, 105, 0.35)",
              background: "rgba(5, 150, 105, 0.08)",
              color: "#047857",
              fontSize: 12,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            <FiRepeat size={13} />
            <span>Investor Account</span>
          </button>
        )}

        <Link
          href="/partner/notification"
          className={styles.notificationBtn}
          title="Notifications"
        >
          <FiBell size={18} />
          {notificationsCount > 0 && (
            <span className={styles.notificationBadge}>
              {notificationsCount > 9 ? "9+" : notificationsCount}
            </span>
          )}
        </Link>

        {username && (
          <div className={styles.userProfile}>
            <div className={styles.avatarPill}>
              <FiUser size={14} className={styles.userIcon} />
              <span className={styles.username}>{username}</span>
            </div>
            {onLogout && (
              <button
                className={styles.logoutBtn}
                onClick={onLogout}
                title="Sign Out"
              >
                <FiLogOut size={15} />
              </button>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
