"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getCurrentUser } from "@/app/integrations/api/auth";
import { getMyOrganization } from "@/app/integrations/api/organization";
import { useNotifications } from "@/app/integrations/hooks/useNotifications";
import { PrivyDashboardWrapper } from "@/app/integrations/web3/PrivyDashboardWrapper";
import { WalletProvider } from "../../integrations/context/WalletContext";
import Sidebar from "./components/layout/SideBar";
import Topbar from "./components/layout/TopBar";
import styles from "./styles/InvestorLayout.module.css";

const PREFERRED_PORTAL_KEY = "remzik_preferred_portal";

export default function InvestorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [canSwitchToPartner, setCanSwitchToPartner] = useState(false);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const { unreadCount } = useNotifications(user?.id, "INVESTORS");

  useEffect(() => {
    let mounted = true;

    async function authorizeInvestor() {
      try {
        const [currentUser, orgData] = await Promise.all([
          getCurrentUser(),
          getMyOrganization().catch(() => null),
        ]);

        if (!mounted) return;

        const hasActiveOrg = Boolean(orgData?.organization);
        const isPartner = currentUser?.role === "PARTNER";
        const isInvestor = currentUser?.role === "INVESTOR";

        if (!isInvestor && !isPartner && !hasActiveOrg) {
          router.replace("/auth/login");
          return;
        }

        const preferred =
          typeof window !== "undefined"
            ? window.localStorage.getItem(PREFERRED_PORTAL_KEY)
            : null;

        if (preferred === "PARTNER" && (hasActiveOrg || isPartner)) {
          router.replace("/partner");
          return;
        }

        setUser(currentUser);
        setCanSwitchToPartner(hasActiveOrg || isPartner);
        setLoading(false);
      } catch {
        if (mounted) {
          router.replace("/auth/login");
        }
      }
    }

    authorizeInvestor();
    return () => {
      mounted = false;
    };
  }, [router]);

  const handleSwitchToPartner = useCallback(() => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(PREFERRED_PORTAL_KEY, "PARTNER");
    }
    router.push("/partner");
  }, [router]);

  if (loading) {
    return (
      <div
        className={styles.container}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          height: "100vh",
        }}
      >
        <div>Loading Investor Portal...</div>
      </div>
    );
  }

  return (
    <PrivyDashboardWrapper>
      <WalletProvider>
        <div className={styles.container}>
          <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
          <div className={styles.main}>
            <Topbar
              onMenuClick={() => setSidebarOpen(true)}
              notificationsCount={unreadCount}
              canSwitchToPartner={canSwitchToPartner}
              onSwitchToPartner={handleSwitchToPartner}
            />
            <div className={styles.content}>{children}</div>
          </div>
        </div>
      </WalletProvider>
    </PrivyDashboardWrapper>
  );
}
