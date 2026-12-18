"use client";

import { useRouter } from "next/navigation";
import { NotificationItem } from "@/app/integrations/types/notification";
import styles from "./notification.module.css";
import clsx from "clsx";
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

interface Props {
  notifications: NotificationItem[];
  onMarkRead: (id: string) => void;
}

export default function NotificationList({ notifications, onMarkRead }: Props) {
  const router = useRouter();
  const list = Array.isArray(notifications) ? notifications : [];

  const handleClick = async (n: NotificationItem) => {
    const isBroadcast = n.isBroadcast || n.id.toString().startsWith("bcast-");

    if (!n.read) {
      if (!isBroadcast) {
        try {
          const apiUrl = await getApiUrl();
          await fetch(`${apiUrl}/notifications/${n.id}/read`, {
            method: "PATCH",
            credentials: "include",
          });
        } catch (e) {
          console.error("Failed to mark notification as read on backend:", e);
        }
      }
      onMarkRead(n.id);
    }

    if (n.actionUrl) {
      router.push(n.actionUrl);
    }
  };

  return (
    <div className={styles.notificationWrapper}>
      {list.map((n) => (
        <div
          key={n.id}
          onClick={() => handleClick(n)}
          className={clsx(styles.notification, !n.read && styles.unread)}
        >
          <div className={styles.content}>
            <strong>{n.title}</strong>
            <p>{n.message}</p>
          </div>
          <span className={styles.date}>
            {n.createdAt
              ? new Date(n.createdAt).toLocaleDateString()
              : "Just now"}
          </span>
        </div>
      ))}
    </div>
  );
}
