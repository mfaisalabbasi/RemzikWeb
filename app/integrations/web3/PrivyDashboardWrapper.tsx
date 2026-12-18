"use client";

import React, { useEffect, useState } from "react";
import { PrivyProvider, usePrivy } from "@privy-io/react-auth";
import { Chain } from "viem";
import { baseSepolia } from "viem/chains";
import api from "@/app/integrations/lib/axios";
import {
  resolveRuntimeConfig,
  RuntimeEnvConfig,
} from "../../integrations/lib/runtime-config";

const DEFAULT_LOCAL_RPC =
  process.env.NEXT_PUBLIC_LOCAL_RPC_URL ||
  process.env.NEXT_PUBLIC_RPC_URL ||
  "http://127.0.0.1:8545";

function buildHardhatLocalChain(rpcUrl: string): Chain {
  return {
    id: Number(
      process.env.NEXT_PUBLIC_LOCAL_CHAIN_ID ||
        process.env.NEXT_PUBLIC_TARGET_CHAIN_ID ||
        31337,
    ),
    name: "Hardhat Local",
    nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
    rpcUrls: {
      default: { http: [rpcUrl] },
      public: { http: [rpcUrl] },
    },
  };
}

function PrivyTokenSyncBridge({ children }: { children: React.ReactNode }) {
  const privy = usePrivy() as any;
  const { ready, authenticated } = privy;

  useEffect(() => {
    if (!ready || authenticated) return;

    async function hydrateCustomAuth() {
      try {
        const res = await api.get("/auth/privy-token", {
          withCredentials: true,
        });
        const token = res.data?.privyCustomToken;
        if (token && typeof privy.loginWithCustomToken === "function") {
          await privy.loginWithCustomToken({ token });
          console.log(
            "✅ [Web] Successfully authenticated with Privy custom token.",
          );
        }
      } catch (err) {
        console.warn("⚠️ [Web] Custom token hydration note:", err);
      }
    }

    hydrateCustomAuth();
  }, [ready, authenticated, privy]);

  return <>{children}</>;
}

export function PrivyDashboardWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  const [runtimeCfg, setRuntimeCfg] = useState<RuntimeEnvConfig | null>(null);

  useEffect(() => {
    let active = true;
    resolveRuntimeConfig()
      .then((cfg) => {
        if (active) setRuntimeCfg(cfg);
      })
      .catch(() => {
        if (active) setRuntimeCfg(null);
      });
    return () => {
      active = false;
    };
  }, []);

  const localRpc =
    runtimeCfg?.mode === "local" && runtimeCfg.rpcUrl
      ? runtimeCfg.rpcUrl
      : DEFAULT_LOCAL_RPC;
  const hardhatLocal = buildHardhatLocalChain(localRpc);

  const targetChainId =
    runtimeCfg?.chainId ??
    Number(
      process.env.NEXT_PUBLIC_PROD_CHAIN_ID ||
        process.env.NEXT_PUBLIC_TARGET_CHAIN_ID ||
        84532,
    );

  const isLocalEnv =
    process.env.NEXT_PUBLIC_USE_LOCAL_CHAIN === "true" ||
    targetChainId === hardhatLocal.id;

  const prodChain: Chain =
    runtimeCfg?.mode === "production" && runtimeCfg.rpcUrl
      ? {
          ...baseSepolia,
          id: runtimeCfg.chainId || baseSepolia.id,
          rpcUrls: {
            ...baseSepolia.rpcUrls,
            default: { http: [runtimeCfg.rpcUrl] },
            public: { http: [runtimeCfg.rpcUrl] },
          },
        }
      : baseSepolia;

  const activeDefaultChain = isLocalEnv ? hardhatLocal : prodChain;

  return (
    <PrivyProvider
      appId={
        process.env.NEXT_PUBLIC_PRIVY_APP_ID || "cmphkt3un00gr0ejug58m3k7o"
      }
      config={{
        appearance: {
          theme: "dark",
          accentColor: "#34D399",
        },
        embeddedWallets: {
          ethereum: {
            createOnLogin: "users-without-wallets",
          },
        },
        defaultChain: activeDefaultChain,
        supportedChains: [prodChain, hardhatLocal],
      }}
    >
      <PrivyTokenSyncBridge>{children}</PrivyTokenSyncBridge>
    </PrivyProvider>
  );
}
