import { resolveRuntimeConfig } from "../../integrations/lib/runtime-config";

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

export const getDashboardStats = async () => {
  const apiUrl = await getApiUrl();
  const res = await fetch(`${apiUrl}/investors/dashboard`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
  });

  if (!res.ok) throw new Error("Failed to fetch investor dashboard stats");
  return res.json();
};

export const getPortfolio = async () => {
  const apiUrl = await getApiUrl();
  const res = await fetch(`${apiUrl}/investors/dashboard`, {
    credentials: "include",
  });

  if (!res.ok) throw new Error("Failed portfolio");
  return res.json();
};
