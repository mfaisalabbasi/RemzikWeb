import axios from "axios";
import { resolveRuntimeConfig } from "./runtime-config";

const FALLBACK_API_URL = (
  process.env.NEXT_PUBLIC_API_URL ||
  process.env.NEXT_PUBLIC_PROD_API_URL ||
  process.env.NEXT_PUBLIC_LOCAL_API_URL ||
  ""
).replace(/\/+$/, "");

const api = axios.create({
  baseURL: FALLBACK_API_URL || undefined,
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true,
});

api.interceptors.request.use(
  async (config) => {
    try {
      const { apiUrl } = await resolveRuntimeConfig();
      const resolved = (apiUrl || FALLBACK_API_URL).replace(/\/+$/, "");
      if (resolved) {
        config.baseURL = resolved;
      }
    } catch {
      if (FALLBACK_API_URL) {
        config.baseURL = FALLBACK_API_URL;
      }
    }

    if (config.data instanceof FormData) {
      if (typeof config.headers?.delete === "function") {
        config.headers.delete("Content-Type");
      } else if (config.headers) {
        delete config.headers["Content-Type"];
      }
    }

    return config;
  },
  (error) => Promise.reject(error),
);

export default api;
