"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  LayoutDashboard,
  Layers,
  TrendingUp,
  Coins,
} from "lucide-react";
import { OrganizationRole } from "@/app/integrations/api/organization";

interface NavItem {
  label: string;
  href: string;
  icon: "dashboard" | "assets" | "funding" | "distribution" | "org";
  roles: OrganizationRole[];
}

const PARTNER_NAV_ITEMS: NavItem[] = [
  {
    label: "Workspace Overview",
    href: "/partner",
    icon: "dashboard",
    roles: ["ORG_ADMIN", "ORIGINATOR", "COMPLIANCE", "FINANCE", "VIEWER"],
  },
  {
    label: "Assets & Properties",
    href: "/partner/assets",
    icon: "assets",
    roles: ["ORG_ADMIN", "ORIGINATOR", "COMPLIANCE", "VIEWER"],
  },
  {
    label: "Funding & Tranches",
    href: "/partner/funding",
    icon: "funding",
    roles: ["ORG_ADMIN", "ORIGINATOR", "FINANCE", "VIEWER"],
  },
  {
    label: "Income & Distributions",
    href: "/partner/distribution",
    icon: "distribution",
    roles: ["ORG_ADMIN", "FINANCE", "VIEWER"],
  },
  {
    label: "Organization & Team",
    href: "/partner/organization",
    icon: "org",
    roles: ["ORG_ADMIN", "ORIGINATOR", "COMPLIANCE", "FINANCE", "VIEWER"],
  },
];

function renderIcon(name: NavItem["icon"]) {
  switch (name) {
    case "dashboard":
      return <LayoutDashboard size={16} />;
    case "assets":
      return <Layers size={16} />;
    case "funding":
      return <TrendingUp size={16} />;
    case "distribution":
      return <Coins size={16} />;
    case "org":
      return <Building2 size={16} />;
  }
}

export function RoleAwarePartnerSidebar({
  organizationName,
  role,
}: {
  organizationName?: string | null;
  role?: OrganizationRole | null;
}) {
  const pathname = usePathname();

  const visibleItems = role
    ? PARTNER_NAV_ITEMS.filter((item) => item.roles.includes(role))
    : PARTNER_NAV_ITEMS.filter(
        (item) =>
          item.href === "/partner" || item.href === "/partner/organization",
      );

  return (
    <aside
      style={{
        width: 240,
        flexShrink: 0,
        borderRight: "1px solid rgba(148, 163, 184, 0.22)",
        padding: 16,
        display: "flex",
        flexDirection: "column",
        gap: 16,
      }}
    >
      <div
        style={{
          padding: 12,
          borderRadius: 10,
          border: "1px solid rgba(148, 163, 184, 0.22)",
        }}
      >
        <div style={{ fontSize: 11, opacity: 0.65 }}>
          Organization Workspace
        </div>
        <div style={{ fontSize: 14, fontWeight: 700, marginTop: 2 }}>
          {organizationName || "Setup Required"}
        </div>
        {role && (
          <div
            style={{
              fontSize: 11,
              fontWeight: 600,
              color: "#059669",
              marginTop: 4,
            }}
          >
            Role: {role}
          </div>
        )}
      </div>

      <nav style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        {visibleItems.map((item) => {
          const active =
            pathname === item.href ||
            (item.href !== "/partner" &&
              Boolean(pathname?.startsWith(`${item.href}/`)));

          return (
            <Link
              key={item.href}
              href={item.href}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "9px 12px",
                borderRadius: 8,
                textDecoration: "none",
                fontSize: 13,
                fontWeight: active ? 700 : 500,
                background: active ? "rgba(5, 150, 105, 0.14)" : "transparent",
                color: active ? "#059669" : "inherit",
              }}
            >
              {renderIcon(item.icon)}
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
