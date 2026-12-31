export interface RuntimeEnvConfig {
  mode: "production" | "local";
  apiUrl: string;
  rpcUrl: string;
  chainId: number;
  contracts: {
    marketplace: string;
    stablecoin: string;
    governance: string;
    yieldNotary: string;
  };
}

const LOCAL_DEFAULTS = {
  apiUrl:
    process.env.NEXT_PUBLIC_LOCAL_API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    "http://localhost:4000/api",
  rpcUrl:
    process.env.NEXT_PUBLIC_LOCAL_RPC_URL ||
    process.env.NEXT_PUBLIC_RPC_URL ||
    "http://localhost:8545",
  chainId: Number(
    process.env.NEXT_PUBLIC_LOCAL_CHAIN_ID ||
      process.env.NEXT_PUBLIC_TARGET_CHAIN_ID ||
      31337,
  ),
  contracts: {
    marketplace:
      process.env.NEXT_PUBLIC_LOCAL_MARKETPLACE_ADDRESS ||
      process.env.NEXT_PUBLIC_MARKETPLACE_ADDRESS ||
      "0xA51c1fc2f0D1a1b8494Ed1FE312d7C3a78Ed91C0",
    stablecoin:
      process.env.NEXT_PUBLIC_LOCAL_STABLECOIN_ADDRESS ||
      process.env.NEXT_PUBLIC_STABLECOIN_ADDRESS ||
      "0x5FbDB2315678afecb367f032d93F642f64180aa3",
    governance:
      process.env.NEXT_PUBLIC_LOCAL_GOVERNANCE_CONTRACT_ADDRESS ||
      process.env.NEXT_PUBLIC_GOVERNANCE_CONTRACT_ADDRESS ||
      "0x610178dA211FEF7D417bC0e6FeD39F05609AD788",
    yieldNotary:
      process.env.NEXT_PUBLIC_LOCAL_YIELD_NOTARY_ADDRESS ||
      process.env.NEXT_PUBLIC_YIELD_NOTARY_ADDRESS ||
      "0x959922bE3CAee4b8Cd9a407cc3ac1C251C2007B1",
  },
};

const PROD_DEFAULTS = {
  apiUrl:
    process.env.NEXT_PUBLIC_PROD_API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    "https://remzikbackend-production.up.railway.app/api",
  rpcUrl:
    process.env.NEXT_PUBLIC_PROD_RPC_URL ||
    process.env.NEXT_PUBLIC_RPC_URL ||
    "",
  chainId: Number(
    process.env.NEXT_PUBLIC_PROD_CHAIN_ID ||
      process.env.NEXT_PUBLIC_TARGET_CHAIN_ID ||
      80002,
  ),
  contracts: {
    marketplace: process.env.NEXT_PUBLIC_PROD_MARKETPLACE_ADDRESS || "",
    stablecoin: process.env.NEXT_PUBLIC_PROD_STABLECOIN_ADDRESS || "",
    governance: process.env.NEXT_PUBLIC_PROD_GOVERNANCE_CONTRACT_ADDRESS || "",
    yieldNotary: process.env.NEXT_PUBLIC_PROD_YIELD_NOTARY_ADDRESS || "",
  },
};

function buildLocalConfig(): RuntimeEnvConfig {
  return {
    mode: "local",
    apiUrl: LOCAL_DEFAULTS.apiUrl,
    rpcUrl: LOCAL_DEFAULTS.rpcUrl,
    chainId: LOCAL_DEFAULTS.chainId,
    contracts: { ...LOCAL_DEFAULTS.contracts },
  };
}

function buildProductionConfig(useProdChain: boolean): RuntimeEnvConfig {
  return {
    mode: "production",
    apiUrl: PROD_DEFAULTS.apiUrl,
    rpcUrl: useProdChain
      ? PROD_DEFAULTS.rpcUrl
      : PROD_DEFAULTS.rpcUrl || LOCAL_DEFAULTS.rpcUrl,
    chainId: PROD_DEFAULTS.chainId,
    contracts: {
      marketplace:
        (useProdChain && PROD_DEFAULTS.contracts.marketplace) ||
        PROD_DEFAULTS.contracts.marketplace ||
        LOCAL_DEFAULTS.contracts.marketplace,
      stablecoin:
        (useProdChain && PROD_DEFAULTS.contracts.stablecoin) ||
        PROD_DEFAULTS.contracts.stablecoin ||
        LOCAL_DEFAULTS.contracts.stablecoin,
      governance:
        (useProdChain && PROD_DEFAULTS.contracts.governance) ||
        PROD_DEFAULTS.contracts.governance ||
        LOCAL_DEFAULTS.contracts.governance,
      yieldNotary:
        (useProdChain && PROD_DEFAULTS.contracts.yieldNotary) ||
        PROD_DEFAULTS.contracts.yieldNotary ||
        LOCAL_DEFAULTS.contracts.yieldNotary,
    },
  };
}

async function isUrlReachable(url: string, timeoutMs = 3000): Promise<boolean> {
  if (!url) return false;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: "GET",
      cache: "no-store",
      signal: controller.signal,
    });
    return res.status < 500;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

async function isRpcReachable(
  rpcUrl: string,
  timeoutMs = 3000,
): Promise<boolean> {
  if (!rpcUrl || rpcUrl.includes("<YOUR_KEY>")) return false;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(rpcUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "eth_chainId",
        params: [],
      }),
      signal: controller.signal,
    });
    if (!res.ok) return false;
    const data = await res.json();
    return Boolean(data?.result);
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

let cachedConfig: RuntimeEnvConfig | null = null;

export async function resolveRuntimeConfig(
  forceRefresh = false,
): Promise<RuntimeEnvConfig> {
  if (cachedConfig && !forceRefresh) return cachedConfig;

  const isBrowser = typeof window !== "undefined";
  const isLocalHost =
    isBrowser &&
    (window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1");

  const preferredMode =
    process.env.NEXT_PUBLIC_RUNTIME_MODE?.trim().toLowerCase();

  if (
    preferredMode === "local" ||
    (isLocalHost && preferredMode !== "production")
  ) {
    cachedConfig = buildLocalConfig();
    return cachedConfig;
  }

  // On deployed non-localhost domains, never fall back to localhost:4000
  if (preferredMode === "production" || (isBrowser && !isLocalHost)) {
    const prodRpcOk = await isRpcReachable(PROD_DEFAULTS.rpcUrl, 3000);
    const useProdChain = prodRpcOk && Boolean(PROD_DEFAULTS.rpcUrl);
    cachedConfig = buildProductionConfig(useProdChain);
    return cachedConfig;
  }

  // SSR / fallback probe path
  const prodRpcOk = await isRpcReachable(PROD_DEFAULTS.rpcUrl, 3000);
  const prodApiOk = await isUrlReachable(PROD_DEFAULTS.apiUrl, 3000);
  const mode: "production" | "local" =
    prodRpcOk && prodApiOk ? "production" : "local";

  cachedConfig =
    mode === "production"
      ? buildProductionConfig(prodRpcOk && Boolean(PROD_DEFAULTS.rpcUrl))
      : buildLocalConfig();

  return cachedConfig;
}
