"use client";

import { useState } from "react";
import styles from "@/app/(app)/partner/styles/PartnerSidebar.module.css";
import Link from "next/link";
import clsx from "clsx";
import { usePathname, useRouter } from "next/navigation";
import { logout } from "@/app/integrations/api/auth";
import {
  OrganizationRole,
  OrganizationSummary,
  setStoredOrganizationId,
} from "@/app/integrations/api/organization";

import {
  FiCreditCard,
  FiHome,
  FiLayers,
  FiUser,
  FiUsers,
  FiLogOut,
  FiBriefcase,
} from "react-icons/fi";
import { AiFillFund } from "react-icons/ai";
import { HandCoins } from "lucide-react";
import { GrDocument } from "react-icons/gr";

interface PartnerNavItem {
  label: string;
  href: string;
  icon: typeof FiHome;
  orgRoles: OrganizationRole[];
}

const navItems: PartnerNavItem[] = [
  {
    label: "Dashboard",
    href: "/partner",
    icon: FiHome,
    orgRoles: ["ORG_ADMIN", "ORIGINATOR", "COMPLIANCE", "FINANCE", "VIEWER"],
  },
  {
    label: "Assets",
    href: "/partner/assets",
    icon: FiLayers,
    orgRoles: ["ORG_ADMIN", "ORIGINATOR", "COMPLIANCE", "VIEWER"],
  },
  {
    label: "Investors",
    href: "/partner/investors",
    icon: FiUsers,
    orgRoles: ["ORG_ADMIN", "ORIGINATOR", "FINANCE", "VIEWER"],
  },
  {
    label: "Funding Progress",
    href: "/partner/funding",
    icon: AiFillFund,
    orgRoles: ["ORG_ADMIN", "ORIGINATOR", "FINANCE", "VIEWER"],
  },
  {
    label: "Distribution",
    href: "/partner/distribution",
    icon: HandCoins,
    orgRoles: ["ORG_ADMIN", "FINANCE", "VIEWER"],
  },
  {
    label: "Documents",
    href: "/partner/documents",
    icon: GrDocument,
    orgRoles: ["ORG_ADMIN", "ORIGINATOR", "COMPLIANCE", "VIEWER"],
  },
  {
    label: "Wallet",
    href: "/partner/wallet",
    icon: FiCreditCard,
    orgRoles: ["ORG_ADMIN", "FINANCE"],
  },
  {
    label: "Organization",
    href: "/partner/organization",
    icon: FiBriefcase,
    orgRoles: ["ORG_ADMIN", "ORIGINATOR", "COMPLIANCE", "FINANCE", "VIEWER"],
  },
  {
    label: "Profile",
    href: "/partner/profile",
    icon: FiUser,
    orgRoles: ["ORG_ADMIN", "ORIGINATOR", "COMPLIANCE", "FINANCE", "VIEWER"],
  },
];

interface NormalizedOrgOption {
  organizationId: string;
  organizationName: string;
  role: OrganizationRole;
}

interface SidebarProps {
  open: boolean;
  onClose: () => void;
  organizationId?: string | null;
  orgRole?: OrganizationRole | null;
  organizationName?: string | null;
  organizations?: OrganizationSummary[];
  onSelectOrganization?: (organizationId: string) => Promise<void> | void;
  switchingOrg?: boolean;
}

export default function PartnerSidebar({
  open,
  onClose,
  organizationId = null,
  orgRole = null,
  organizationName = null,
  organizations = [],
  onSelectOrganization,
  switchingOrg = false,
}: SidebarProps) {
  const pathname = usePathname() || "";
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  const visibleItems = orgRole
    ? navItems.filter((item) => item.orgRoles.includes(orgRole))
    : navItems.filter(
        (item) =>
          item.href === "/partner/organization" ||
          item.href === "/partner/profile",
      );

  const selectableOrgs: NormalizedOrgOption[] = organizations
    .filter(
      (o: any) => !o?.status || String(o.status).toUpperCase() === "ACTIVE",
    )
    .map((o: any) => ({
      organizationId: String(o.organizationId || o.id || ""),
      organizationName: String(
        o.organizationName || o.legalName || "Organization",
      ),
      role: (o.role || orgRole || "VIEWER") as OrganizationRole,
    }))
    .filter((o) => Boolean(o.organizationId));

  if (
    organizationId &&
    !selectableOrgs.some((o) => o.organizationId === organizationId)
  ) {
    selectableOrgs.unshift({
      organizationId,
      organizationName: organizationName || "Active Organization",
      role: (orgRole || "VIEWER") as OrganizationRole,
    });
  }

  const handleLinkClick = () => {
    if (open) onClose();
  };

  const handleLogout = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await logout();
    } catch (err) {
      console.error("Logout failed:", err);
    } finally {
      setStoredOrganizationId(null);
      router.push("/auth/login");
      setSigningOut(false);
    }
  };

  return (
    <>
      {open && <div className={styles.backdrop} onClick={onClose} />}

      <aside className={clsx(styles.sidebar, open && styles.open)}>
        {(organizationName || selectableOrgs.length > 0) && (
          <div style={{ padding: "12px 16px 8px", fontSize: 11 }}>
            <div
              style={{
                fontSize: 10,
                textTransform: "uppercase",
                letterSpacing: "0.04em",
                opacity: 0.65,
                marginBottom: 4,
              }}
            >
              Active Workspace
            </div>

            {selectableOrgs.length > 1 && onSelectOrganization ? (
              <select
                aria-label="Active Organization"
                value={
                  organizationId ?? selectableOrgs[0]?.organizationId ?? ""
                }
                disabled={switchingOrg}
                onChange={(e) => {
                  if (e.target.value) {
                    void onSelectOrganization(e.target.value);
                  }
                }}
                style={{
                  width: "100%",
                  padding: "6px 8px",
                  borderRadius: 6,
                  border: "1px solid rgba(5, 150, 105, 0.35)",
                  backgroundColor: "rgba(5, 150, 105, 0.08)",
                  color: "inherit",
                  fontSize: 11,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                {selectableOrgs.map((org) => (
                  <option key={org.organizationId} value={org.organizationId}>
                    {org.organizationName} ({org.role})
                  </option>
                ))}
              </select>
            ) : (
              <div style={{ fontWeight: 700, opacity: 0.92 }}>
                {organizationName || selectableOrgs[0]?.organizationName}
              </div>
            )}

            {orgRole && (
              <div
                style={{
                  fontSize: 10,
                  color: "#059669",
                  fontWeight: 600,
                  marginTop: 4,
                }}
              >
                {switchingOrg ? "Switching workspace..." : `Role: ${orgRole}`}
              </div>
            )}
          </div>
        )}

        <nav className={styles.nav}>
          {visibleItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href ||
              (item.href !== "/partner" &&
                pathname.startsWith(`${item.href}/`));

            return (
              <Link
                key={item.href}
                href={item.href}
                className={clsx(styles.link, isActive && styles.activeLink)}
                onClick={handleLinkClick}
              >
                <Icon size={19} className={styles.navIcon} />
                <span className={styles.label}>{item.label}</span>
                {isActive && <div className={styles.activeIndicator} />}
              </Link>
            );
          })}
        </nav>

        <div className={styles.footer}>
          <button
            type="button"
            className={styles.logout}
            disabled={signingOut}
            onClick={() => void handleLogout()}
          >
            <FiLogOut size={18} />
            <span>{signingOut ? "Signing Out..." : "Sign Out"}</span>
          </button>
        </div>
      </aside>
    </>
  );
}
