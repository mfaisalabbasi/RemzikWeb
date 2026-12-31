"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "@/app/(public)/styles/Navbar.module.css";
import GetStartedCTA from "./GetStarted";
import Image from "next/image";
import Logo from "@/public/finalrem.png";
import { FiShield, FiMenu, FiX } from "react-icons/fi";

interface NavbarProps {
  onMenuClick?: () => void;
}

export default function Navbar({ onMenuClick }: NavbarProps) {
  const pathname = usePathname() ?? "";
  const isIntelligenceRoute = pathname.startsWith("/intelligence");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Close the mobile menu automatically whenever the route changes
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const handleToggleMenu = () => {
    setMobileMenuOpen((prev) => !prev);
    onMenuClick?.();
  };

  const closeMenu = () => setMobileMenuOpen(false);

  return (
    <header className={styles.header}>
      <nav className={styles.nav} aria-label="Primary navigation">
        <div className={styles.leftSection}>
          <Link href="/" className={styles.brand} onClick={closeMenu}>
            <Image
              src={Logo}
              alt="Remzik Protocol"
              width={120}
              height={22}
              priority
              loading="eager"
              className={styles.logoImg}
            />
          </Link>
        </div>

        {/* Center Links (Desktop) */}
        <div className={styles.centerLinks}>
          <Link href="/#marketplace" className={styles.navLink}>
            Marketplace
          </Link>
          <Link href="/#compliance" className={styles.navLink}>
            Security &amp; Trust
          </Link>
          <Link
            href="/intelligence"
            className={`${styles.navLink} ${
              isIntelligenceRoute ? styles.navLinkActive : ""
            }`}
          >
            Intelligence
          </Link>
        </div>

        {/* Right Section */}
        <div className={styles.rightSection}>
          <div className={styles.secureBadge}>
            <FiShield size={12} color="#34d399" />
            <span>256-Bit SSL</span>
          </div>

          {/* Desktop CTA */}
          <div className={styles.desktopCta}>
            <GetStartedCTA />
          </div>

          {/* Mobile Hamburger Button */}
          <button
            type="button"
            onClick={handleToggleMenu}
            className={styles.menuBtn}
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <FiX size={20} /> : <FiMenu size={20} />}
          </button>
        </div>
      </nav>

      {/* Mobile Dropdown Menu */}
      {mobileMenuOpen && (
        <div className={styles.mobileMenu}>
          <Link
            href="/#marketplace"
            className={styles.mobileNavLink}
            onClick={closeMenu}
          >
            Marketplace
          </Link>
          <Link
            href="/#compliance"
            className={styles.mobileNavLink}
            onClick={closeMenu}
          >
            Security &amp; Trust
          </Link>
          <Link
            href="/intelligence"
            className={`${styles.mobileNavLink} ${
              isIntelligenceRoute ? styles.navLinkActive : ""
            }`}
            onClick={closeMenu}
          >
            Intelligence
          </Link>

          <div className={styles.mobileCtaWrapper}>
            <GetStartedCTA />
          </div>
        </div>
      )}
    </header>
  );
}
