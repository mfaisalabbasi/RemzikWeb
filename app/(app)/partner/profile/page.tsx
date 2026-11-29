"use client";

import { useCallback, useEffect, useState } from "react";
import styles from "./styles/Profile.module.css";
import ProfileForm from "./ProfileForm";
import ProfileStats from "./ProfileStats";
import ProfileAvatar from "./ProfileAvatar";
import { getProfile, getProfileStats } from "@/app/integrations/api/profile";

export default function PartnerProfilePage() {
  const [profile, setProfile] = useState<any>(null);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setErrorMsg(null);
    try {
      const [profileRes, statsRes] = await Promise.all([
        getProfile(),
        getProfileStats(),
      ]);

      setProfile(profileRes);
      setStats(statsRes);
    } catch (err: any) {
      console.error("Failed to fetch profile data:", err);
      setErrorMsg(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to load profile data.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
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

  const currency = String(profile?.currency || "SAR");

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
            Manage account identity, profile media, and verified operational
            telemetry.
          </p>
        </div>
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
