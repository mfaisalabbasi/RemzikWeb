"use client";

import { useEffect, useState, useRef, useMemo } from "react";
import { io, Socket } from "socket.io-client";
import { useAlert } from "../Alert/AlertContext";
import { NotificationItem } from "@/app/integrations/types/notification";
import { resolveRuntimeConfig } from "../../integrations/lib/runtime-config";

const DEFAULT_API_URL = (
  process.env.NEXT_PUBLIC_LOCAL_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:4000/api"
).replace(/\/+$/, "");

export const useNotifications = (userId: string | undefined, role?: string) => {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const { showAlert } = useAlert();
  const socketRef = useRef<Socket | null>(null);

  const getReadBroadcasts = (): string[] => {
    if (typeof window === "undefined" || !userId) return [];
    return JSON.parse(localStorage.getItem(`read_bcasts_${userId}`) || "[]");
  };

  const unreadCount = useMemo(() => {
    const readBcastIds = getReadBroadcasts();
    return notifications.filter((n) => {
      const isB = n.isBroadcast || n.id.toString().startsWith("bcast-");
      if (isB) return !readBcastIds.includes(n.id.toString());
      return !n.read;
    }).length;
  }, [notifications, userId]);

  const markAsReadLocal = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n)),
    );
    if (id.toString().startsWith("bcast-")) {
      const readIds = getReadBroadcasts();
      if (!readIds.includes(id)) {
        localStorage.setItem(
          `read_bcasts_${userId}`,
          JSON.stringify([...readIds, id]),
        );
      }
    }
  };

  useEffect(() => {
    if (!userId) return;
    let isMounted = true;

    const init = async () => {
      let resolvedApiUrl = DEFAULT_API_URL;
      try {
        const cfg = await resolveRuntimeConfig();
        if (cfg.apiUrl) {
          resolvedApiUrl = cfg.apiUrl.replace(/\/+$/, "");
        }
      } catch {
        resolvedApiUrl = DEFAULT_API_URL;
      }

      try {
        const res = await fetch(
          `${resolvedApiUrl}/notifications?role=${encodeURIComponent(role || "")}`,
          { credentials: "include" },
        );
        const data = await res.json();
        if (isMounted) setNotifications(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error("Failed to load notification history:", err);
      } finally {
        if (isMounted) setLoading(false);
      }

      if (!isMounted) return;

      const socketUrl = resolvedApiUrl.replace(/\/api\/?$/, "");
      const cleanRole = role?.toLowerCase().trim().replace(/s$/, "");

      socketRef.current = io(`${socketUrl}/notifications`, {
        query: { userId, role: cleanRole },
        transports: ["websocket"],
        withCredentials: true,
      });

      const inject = (data: any, forceBcast = false) => {
        if (!isMounted) return;

        const isB = forceBcast || data.isBroadcast === true;
        const rawId = data.id?.toString() || Date.now().toString();

        const finalId = isB
          ? rawId.startsWith("bcast-")
            ? rawId
            : `bcast-${rawId}`
          : rawId;

        setNotifications((prev) => {
          if (prev.some((n) => n.id.toString() === finalId)) return prev;

          setTimeout(
            () =>
              showAlert(isB ? "info" : "success", data.title || "New Update"),
            50,
          );

          const newEntry: NotificationItem = {
            ...data,
            id: finalId,
            isBroadcast: isB,
            read: false,
            createdAt: data.createdAt || new Date().toISOString(),
          };
          return [newEntry, ...prev];
        });
      };

      socketRef.current.on("broadcast:general", (d) => inject(d, true));
      socketRef.current.on("broadcast:targeted", (d) => inject(d, true));
      socketRef.current.on("new_notification", (d) => inject(d, false));
    };

    init();

    return () => {
      isMounted = false;
      socketRef.current?.disconnect();
    };
  }, [userId, role]);

  return { notifications, unreadCount, markAsReadLocal, loading };
};
