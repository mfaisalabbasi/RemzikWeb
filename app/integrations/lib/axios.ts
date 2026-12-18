import axios from "axios";
import { resolveRuntimeConfig } from "./runtime-config";

const DEFAULT_LOCAL_API_URL = (
  process.env.NEXT_PUBLIC_LOCAL_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:4000/api"
).replace(/\/+$/, "");

const api = axios.create({
  baseURL: DEFAULT_LOCAL_API_URL,
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true,
});

api.interceptors.request.use(
  async (config) => {
    try {
      const { apiUrl } = await resolveRuntimeConfig();
      if (apiUrl) {
        config.baseURL = apiUrl.replace(/\/+$/, "");
      }
    } catch {
      config.baseURL = DEFAULT_LOCAL_API_URL;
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
