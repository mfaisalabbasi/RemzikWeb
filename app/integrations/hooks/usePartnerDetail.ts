"use client";
import { useState, useEffect } from "react";
import { resolveRuntimeConfig } from "../../integrations/lib/runtime-config";

const DEFAULT_API_URL = (
  process.env.NEXT_PUBLIC_LOCAL_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:4000/api"
).replace(/\/+$/, "");

export const usePartnerDetail = (id: string) => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchDetail = async () => {
    try {
      const { apiUrl } = await resolveRuntimeConfig();
      const baseUrl = (apiUrl || DEFAULT_API_URL).replace(/\/+$/, "");
      const res = await fetch(`${baseUrl}/admin/partners/${id}`, {
        credentials: "include",
      });
      const json = await res.json();
      setData(json);
    } catch (err) {
      console.error("Failed to fetch partner detail", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) fetchDetail();
  }, [id]);

  return { data, loading, refresh: fetchDetail };
};
