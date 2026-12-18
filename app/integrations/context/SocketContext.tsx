"use client";
import { createContext, useContext, useEffect, useRef } from "react";
import { io, Socket } from "socket.io-client";
import { resolveRuntimeConfig } from "../../integrations/lib/runtime-config";

const DEFAULT_API_URL = (
  process.env.NEXT_PUBLIC_LOCAL_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:4000/api"
).replace(/\/+$/, "");

const SocketContext = createContext<Socket | null>(null);

export const SocketProvider = ({
  userId,
  children,
}: {
  userId: string | undefined;
  children: React.ReactNode;
}) => {
  const socketRef = useRef<Socket | null>(null);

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

      if (!isMounted) return;

      const socketUrl = resolvedApiUrl.replace(/\/api\/?$/, "");
      socketRef.current = io(socketUrl, {
        query: { userId },
        transports: ["websocket"],
      });
    };

    init();

    return () => {
      isMounted = false;
      socketRef.current?.disconnect();
      socketRef.current = null;
    };
  }, [userId]);

  return (
    <SocketContext.Provider value={socketRef.current}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
