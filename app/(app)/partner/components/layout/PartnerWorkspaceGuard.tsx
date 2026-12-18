"use client";

import { ReactNode, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import api from "../../../../integrations/lib/axios";
import {
  getMyOrganization,
  MyOrganizationResponse,
  OrganizationRole,
} from "@/app/integrations/api/organization";
import { RoleAwarePartnerSidebar } from "./RoleAwarePartnerSidebar";

const PREFERRED_PORTAL_KEY = "remzik_preferred_portal";

const ROUTE_ROLE_ACCESS: Array<{
  prefix: string;
  exact?: boolean;
  roles: OrganizationRole[];
}> = [
  {
    prefix: "/partner",
    exact: true,
    roles: ["ORG_ADMIN", "ORIGINATOR", "COMPLIANCE", "FINANCE", "VIEWER"],
  },
  {
    prefix: "/partner/assets",
    roles: ["ORG_ADMIN", "ORIGINATOR", "COMPLIANCE", "VIEWER"],
  },
  {
    prefix: "/partner/investors",
    roles: ["ORG_ADMIN", "ORIGINATOR", "FINANCE", "VIEWER"],
  },
  {
    prefix: "/partner/funding",
    roles: ["ORG_ADMIN", "ORIGINATOR", "FINANCE", "VIEWER"],
  },
  {
    prefix: "/partner/distribution",
    roles: ["ORG_ADMIN", "FINANCE", "VIEWER"],
  },
  {
    prefix: "/partner/documents",
    roles: ["ORG_ADMIN", "ORIGINATOR", "COMPLIANCE", "VIEWER"],
  },
  {
    prefix: "/partner/wallet",
    roles: ["ORG_ADMIN", "FINANCE"],
  },
  {
    prefix: "/partner/organization",
    roles: ["ORG_ADMIN", "ORIGINATOR", "COMPLIANCE", "FINANCE", "VIEWER"],
  },
  {
    prefix: "/partner/profile",
    roles: ["ORG_ADMIN", "ORIGINATOR", "COMPLIANCE", "FINANCE", "VIEWER"],
  },
];

function isPathAllowedForOrgRole(
  pathname: string,
  role?: OrganizationRole | null,
): boolean {
  if (!role) return true;
  const matchedRule = ROUTE_ROLE_ACCESS.find((rule) =>
    rule.exact
      ? pathname === rule.prefix
      : pathname === rule.prefix || pathname.startsWith(`${rule.prefix}/`),
  );
  if (!matchedRule) return true;
  return matchedRule.roles.includes(role);
}

export function PartnerWorkspaceGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  const [checking, setChecking] = useState(true);
  const [orgContext, setOrgContext] = useState<MyOrganizationResponse | null>(
    null,
  );

  useEffect(() => {
    let active = true;

    async function checkAccess() {
      if (active) setChecking(true);
      try {
        const [orgRes, meRes] = await Promise.all([
          getMyOrganization().catch(() => null),
          api
            .get("/users/me")
            .then((r) => r.data?.user ?? r.data)
            .catch(() => null),
        ]);

        if (!active) return;
        setOrgContext(orgRes);

        const isAuthenticated = Boolean(meRes?.id || meRes?.email);
        const hasActiveOrg = Boolean(orgRes?.organization);
        const isPartnerAccount = meRes?.role === "PARTNER";

        if (!isAuthenticated) {
          const nextParam = pathname
            ? `?next=${encodeURIComponent(pathname)}`
            : "";
          router.replace(`/auth/login${nextParam}`);
          return;
        }

        if (!hasActiveOrg && !isPartnerAccount) {
          if (typeof window !== "undefined") {
            window.localStorage.setItem(PREFERRED_PORTAL_KEY, "INVESTOR");
          }
          router.replace("/investor");
          return;
        }

        if (
          hasActiveOrg &&
          pathname &&
          !isPathAllowedForOrgRole(pathname, orgRes?.currentRole)
        ) {
          router.replace("/partner/organization");
          return;
        }

        if (active) setChecking(false);
      } catch {
        if (active) setChecking(false);
      }
    }

    void checkAccess();
    return () => {
      active = false;
    };
  }, [pathname, router]);

  if (checking) {
    return (
      <div style={{ padding: 24 }}>
        <span>Loading Partner Workspace...</span>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      <RoleAwarePartnerSidebar
        organizationName={orgContext?.organization?.legalName}
        role={orgContext?.currentRole}
      />
      <main style={{ flex: 1, minWidth: 0 }}>{children}</main>
    </div>
  );
}
