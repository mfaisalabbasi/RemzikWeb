"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import styles from "./styles/Profile.module.css";
import ProfileForm from "./ProfileForm";
import ProfileStats from "./ProfileStats";
import ProfileAvatar from "./ProfileAvatar";
import {
  getProfile,
  getProfileStats,
  PartnerProfileResponse,
  PartnerProfileStatsResponse,
} from "@/app/integrations/api/profile";
import {
  getMyOrganization,
  getStoredOrganizationId,
  MyOrganizationResponse,
} from "@/app/integrations/api/organization";

export default function PartnerProfilePage() {
  const [profile, setProfile] = useState<PartnerProfileResponse | null>(null);
  const [stats, setStats] = useState<PartnerProfileStatsResponse | null>(null);
  const [orgContext, setOrgContext] = useState<MyOrganizationResponse | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const activeRef = useRef(true);

  useEffect(() => {
    activeRef.current = true;
    return () => {
      activeRef.current = false;
    };
  }, []);

  const fetchData = useCallback(async () => {
    if (activeRef.current) {
      setErrorMsg(null);
    }
    const activeOrgId = getStoredOrganizationId();

    try {
      const [profileResult, statsResult, orgResult] = await Promise.allSettled([
        getProfile(activeOrgId),
        getProfileStats(activeOrgId),
        getMyOrganization().catch(() => null),
      ]);

      if (!activeRef.current) return;

      if (orgResult.status === "fulfilled" && orgResult.value) {
        setOrgContext(orgResult.value);
      } else {
        setOrgContext(null);
      }

      if (profileResult.status === "fulfilled" && profileResult.value) {
        setProfile(profileResult.value);
      } else {
        const reason: any =
          profileResult.status === "rejected" ? profileResult.reason : null;
        setErrorMsg(
          reason?.response?.data?.message ||
            reason?.message ||
            "Unable to load profile data.",
        );
      }

      if (statsResult.status === "fulfilled" && statsResult.value) {
        setStats(statsResult.value);
      } else {
        setStats(null);
      }
    } catch (err: any) {
      if (!activeRef.current) return;
      console.error("Failed to fetch profile data:", err);
      setErrorMsg(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to load profile data.",
      );
    } finally {
      if (activeRef.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  if (loading) {
    return (
      <div className={styles.loadingState}>
        <div className={styles.loaderSpinner}></div>
        <span>Synchronizing Corporate Profile...</span>
      </div>
    );
  }

  if (errorMsg && !profile) {
    return <p className={styles.error}>{errorMsg}</p>;
  }

  if (!profile) {
    return <p className={styles.error}>Profile not found</p>;
  }

  const currency = String(
    profile?.currency || orgContext?.organization?.defaultCurrency || "SAR",
  );

  return (
    <div className={styles.wrapper}>
      <div className={styles.headerBlock}>
        <div>
          <div className={styles.breadcrumb}>
            Remzik Protocol / Partner Portal
          </div>
          <h2 className={styles.pageTitle}>
            Profile &amp; <span style={{ color: "#059669" }}>Telemetry</span>
          </h2>
          <p className={styles.pageSubtitle}>
            Manage account identity, profile media, and active workspace
            context.
          </p>
        </div>

        {orgContext?.organization && (
          <div
            style={{
              textAlign: "right",
              fontSize: 12,
              lineHeight: 1.5,
              padding: "8px 12px",
              borderRadius: 10,
              border: "1px solid rgba(148, 163, 184, 0.25)",
            }}
          >
            <div>
              <strong>Active Organization:</strong>{" "}
              {orgContext.organization.legalName}
            </div>
            {orgContext.currentRole && (
              <div style={{ color: "#059669", fontWeight: 700 }}>
                Role: {orgContext.currentRole}
              </div>
            )}
          </div>
        )}
      </div>

      <div className={styles.profileLayoutGrid}>
        <div className={styles.profileLeftCol}>
          <ProfileAvatar avatar={profile.avatar} setProfile={setProfile} />
          {stats && <ProfileStats stats={stats} currency={currency} />}
        </div>
        <div className={styles.profileRightCol}>
          <ProfileForm profile={profile} onUpdated={fetchData} />
        </div>
      </div>
    </div>
  );
}
