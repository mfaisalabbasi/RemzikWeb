"use client";

import Link from "next/link";
import Image from "next/image";
import styles from "@/app/(public)/styles/Footer.module.css";
import Logo from "@/public/finalrem.png";
import { Mail } from "lucide-react";

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        {/* Brand Column */}
        <div className={styles.brandColumn}>
          <div className={styles.logoWrapper}>
            <Image
              src={Logo}
              alt="Remzic"
              width={130}
              height={24}
              className={styles.logoImg}
            />
          </div>
          <p className={styles.tagline}>
            Global real-world asset (RWA) investment and tokenization
            infrastructure built on Islamic finance principles.
          </p>
        </div>

        {/* Links Navigation Grid */}
        <div className={styles.linksGrid}>
          <div className={styles.linkGroup}>
            <h4>Platform</h4>
            <Link href="/#how-it-works">How It Works</Link>
            <Link href="/#asset-classes">Asset Classes</Link>
            <Link href="/#compliance">Islamic Finance</Link>
          </div>

          <div className={styles.linkGroup}>
            <h4>Remzic</h4>
            <Link href="/#about">About Remzic</Link>
            <a href="mailto:contact@remzic.com" className={styles.emailLink}>
              <Mail size={14} /> contact@remzic.com
            </a>
          </div>

          <div className={styles.linkGroup}>
            <h4>Legal &amp; Governance</h4>
            <Link href="/terms">Terms of Service</Link>
            <Link href="/privacy">Privacy Policy</Link>
            <Link href="/compliance">Compliance &amp; Shariah</Link>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className={styles.bottomBar}>
        <div className={styles.bottomInner}>
          <p>© {new Date().getFullYear()} Remzic. All rights reserved.</p>
          <p className={styles.complianceText}>
            Institutional infrastructure for asset originators, financial
            institutions, and eligible investors.
          </p>
        </div>
      </div>
    </footer>
  );
}
