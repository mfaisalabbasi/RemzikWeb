"use client";

import { useEffect, useState } from "react";
import styles from "../components/profile/profile.module.css";
import { AdminProfile } from "../components/profile/AdminProfile";
import { AdminActivityLog } from "../components/profile/AdminActivityLog";
import { SecuritySettings } from "../components/profile/SecuritySettings";
import { resolveRuntimeConfig } from "../../../integrations/lib/runtime-config";

const DEFAULT_API_URL = (
  process.env.NEXT_PUBLIC_LOCAL_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:4000/api"
).replace(/\/+$/, "");

async function getApiUrl(): Promise<string> {
  try {
    const cfg = await resolveRuntimeConfig();
    return (cfg.apiUrl || DEFAULT_API_URL).replace(/\/+$/, "");
  } catch {
    return DEFAULT_API_URL;
  }
}

export default function ProfilePage() {
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    let active = true;

    const fetchMe = async () => {
      try {
        const apiUrl = await getApiUrl();
        const res = await fetch(`${apiUrl}/admin/me`, {
          credentials: "include",
        });
        const data = await res.json();
        if (active) setUser(data);
      } catch (err) {
        console.error("Identity sync failed", err);
      }
    };

    fetchMe();

    return () => {
      active = false;
    };
  }, []);

  return (
    <main className={styles.profilePage}>
      <div className={styles.mainGrid}>
        <div className={styles.column}>
          <AdminProfile user={user} />
          <SecuritySettings user={user} />
        </div>
        <div className={styles.column}>
          <AdminActivityLog />
        </div>
      </div>
    </main>
  );
}
