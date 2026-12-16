"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "@/app/(public)/styles/Intelligence.module.css";

const SIDEBAR_ITEMS = [
  { label: "Intelligence Home", href: "/intelligence" },
  { label: "Research", href: "/intelligence/research" },
  { label: "Insights", href: "/intelligence/insights" },
  { label: "Industry Interviews", href: "/intelligence/interviews" },
  { label: "Videos", href: "/intelligence/videos" },
  { label: "Newsletter", href: "/intelligence/newsletter" },
  { label: "About Remzik Intelligence", href: "/intelligence/about" },
];

export default function IntelligenceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname() ?? "";

  return (
    <div className={styles.wrapper}>
      <div className={styles.workspace}>
        <aside className={styles.sidebar} aria-label="Remzik Intelligence menu">
          <div className={styles.sidebarHeader}>
            <p className={styles.sidebarEyebrow}>Research Desk</p>
            <p className={styles.sidebarTitle}>Remzik Intelligence</p>
          </div>

          <nav className={styles.sidebarNav}>
            {SIDEBAR_ITEMS.map((item) => {
              const isActive =
                item.href === "/intelligence"
                  ? pathname === "/intelligence"
                  : pathname === item.href ||
                    pathname.startsWith(`${item.href}/`);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`${styles.sidebarLink} ${
                    isActive ? styles.sidebarLinkActive : ""
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className={styles.sidebarFootnote}>
            <b style={{ color: "#A52A2A", fontSize: "14px" }}>Note:- </b>
            Remzik Intelligence is the educational research and industry
            insights initiative of Remzik Protocol. Nothing published here
            constitutes investment advice, a financial promotion or
            solicitation, regulatory authorization, or a Shariah ruling.
          </div>
        </aside>

        <main className={styles.main}>{children}</main>
      </div>
    </div>
  );
}
