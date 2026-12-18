"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { io } from "socket.io-client";
import { resolveRuntimeConfig } from "../../integrations/lib/runtime-config";

const DEFAULT_API_URL = (
  process.env.NEXT_PUBLIC_LOCAL_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:4000/api"
).replace(/\/+$/, "");

const NotificationContext = createContext<any>(null);

export const NotificationProvider = ({
  children,
  userId,
}: {
  children: React.ReactNode;
  userId?: string;
}) => {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) return;
    let isMounted = true;
    let socket: ReturnType<typeof io> | null = null;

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
        const res = await fetch(`${resolvedApiUrl}/notifications`, {
          credentials: "include",
        });
        const data = await res.json();
        if (isMounted) {
          setNotifications(Array.isArray(data) ? data : []);
          setLoading(false);
        }
      } catch (err) {
        console.error("Failed to fetch notifications:", err);
        if (isMounted) setLoading(false);
      }

      if (!isMounted) return;

      const socketUrl = resolvedApiUrl.replace(/\/api\/?$/, "");
      socket = io(socketUrl, {
        query: { userId },
        withCredentials: true,
      });

      socket.on("new_notification", (data) => {
        if (isMounted) {
          setNotifications((prev) => [data, ...prev]);
        }
      });
    };

    init();

    return () => {
      isMounted = false;
      socket?.disconnect();
    };
  }, [userId]);

  return (
    <NotificationContext.Provider
      value={{ notifications, setNotifications, loading }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotificationContext = () => useContext(NotificationContext);
