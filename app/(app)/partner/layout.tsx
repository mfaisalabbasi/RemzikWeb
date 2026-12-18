"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { getCurrentUser } from "@/app/integrations/api/auth";
import {
  getMyOrganization,
  MyOrganizationResponse,
  OrganizationRole,
  selectOrganizationContext,
  setStoredOrganizationId,
} from "@/app/integrations/api/organization";
import { useNotifications } from "@/app/integrations/hooks/useNotifications";
import PartnerSidebar from "./components/layout/PartnerSidebar";
import PartnerTopbar from "./components/layout/PartnerTopbar";
import styles from "./styles/PartnerLayout.module.css";
import { PrivyDashboardWrapper } from "@/app/integrations/web3/PrivyDashboardWrapper";
import { WalletProvider } from "@/app/integrations/context/WalletContext";

const PREFERRED_PORTAL_KEY = "remzik_preferred_portal";

export const ROUTE_ROLE_ACCESS: Array<{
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

export function isPathAllowedForOrgRole(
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

export default function PartnerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [switchingOrg, setSwitchingOrg] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [orgContext, setOrgContext] = useState<MyOrganizationResponse | null>(
    null,
  );
  const router = useRouter();
  const pathname = usePathname();
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const { unreadCount } = useNotifications(user?.id, "PARTNERS");

  useEffect(() => {
    let active = true;

    async function authorizeWorkspace() {
      try {
        const [currentUser, orgData] = await Promise.all([
          getCurrentUser(),
          getMyOrganization().catch(() => null),
        ]);

        if (!active || !mountedRef.current) return;

        const isPartnerAccount = currentUser?.role === "PARTNER";
        const hasActiveOrgMembership = Boolean(orgData?.organization);

        if (!isPartnerAccount && !hasActiveOrgMembership) {
          router.replace("/auth/login");
          return;
        }

        if (orgData?.organization?.id) {
          setStoredOrganizationId(orgData.organization.id);
        }

        setUser(currentUser);
        setOrgContext(orgData);
        setLoading(false);
      } catch {
        if (active && mountedRef.current) {
          router.replace("/auth/login");
        }
      }
    }

    void authorizeWorkspace();
    return () => {
      active = false;
    };
  }, [router]);

  const refreshOrgContext = useCallback(async () => {
    try {
      const currentUser = await getCurrentUser();
      const updatedOrg = await getMyOrganization().catch(() => null);

      if (!mountedRef.current) return;

      const isPartnerAccount = currentUser?.role === "PARTNER";
      const hasActiveOrgMembership = Boolean(updatedOrg?.organization);

      if (!isPartnerAccount && !hasActiveOrgMembership) {
        router.replace("/auth/login");
        return;
      }

      setUser(currentUser);
      if (updatedOrg?.organization?.id) {
        setStoredOrganizationId(updatedOrg.organization.id);
      } else {
        setStoredOrganizationId(null);
      }
      setOrgContext(updatedOrg);
    } catch {
      if (mountedRef.current) {
        router.replace("/auth/login");
      }
    }
  }, [router]);

  useEffect(() => {
    const handleOrgChanged = () => {
      void refreshOrgContext();
    };
    window.addEventListener("remzik:org-changed", handleOrgChanged);
    return () => {
      window.removeEventListener("remzik:org-changed", handleOrgChanged);
    };
  }, [refreshOrgContext]);

  useEffect(() => {
    if (loading) return;
    const activeOrgRole = orgContext?.currentRole ?? null;
    if (
      orgContext?.organization &&
      pathname &&
      !isPathAllowedForOrgRole(pathname, activeOrgRole)
    ) {
      router.replace("/partner/organization");
    }
  }, [loading, orgContext, pathname, router]);

  const handleSelectOrganization = useCallback(
    async (organizationId: string) => {
      if (!organizationId || organizationId === orgContext?.organization?.id) {
        return;
      }
      setSwitchingOrg(true);
      setStoredOrganizationId(organizationId);
      try {
        await selectOrganizationContext(organizationId);
        const updatedOrg = await getMyOrganization().catch(() => null);
        if (!mountedRef.current) return;
        setOrgContext(updatedOrg);
        window.dispatchEvent(new Event("remzik:org-changed"));
        if (
          updatedOrg?.organization &&
          pathname &&
          !isPathAllowedForOrgRole(pathname, updatedOrg.currentRole)
        ) {
          router.replace("/partner/organization");
        }
      } finally {
        if (mountedRef.current) {
          setSwitchingOrg(false);
        }
      }
    },
    [orgContext?.organization?.id, pathname, router],
  );

  const handleSwitchToInvestor = useCallback(() => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(PREFERRED_PORTAL_KEY, "INVESTOR");
    }
    router.push("/investor");
  }, [router]);

  if (loading) return <div>Loading...</div>;

  const contentKey = `${orgContext?.organization?.id ?? "default"}:${orgContext?.currentRole ?? "none"}`;
  const canSwitchToInvestor = user?.role === "INVESTOR";

  return (
    <PrivyDashboardWrapper>
      <WalletProvider>
        <div className={styles.layout}>
          <PartnerSidebar
            open={sidebarOpen}
            onClose={() => setSidebarOpen(false)}
            organizationId={orgContext?.organization?.id ?? null}
            orgRole={orgContext?.currentRole ?? null}
            organizationName={orgContext?.organization?.legalName ?? null}
            organizations={orgContext?.organizations ?? []}
            onSelectOrganization={handleSelectOrganization}
            switchingOrg={switchingOrg}
          />
          <div className={styles.main}>
            <PartnerTopbar
              onMenuClick={() => setSidebarOpen(true)}
              notificationsCount={unreadCount}
              canSwitchToInvestor={canSwitchToInvestor}
              onSwitchToInvestor={handleSwitchToInvestor}
            />
            <div key={contentKey} className={styles.content}>
              {children}
            </div>
          </div>
        </div>
      </WalletProvider>
    </PrivyDashboardWrapper>
  );
}
