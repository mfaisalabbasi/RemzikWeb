import { useState, useEffect } from "react";
import { resolveRuntimeConfig } from "../../integrations/lib/runtime-config";
const DEFAULT_API_URL = (
  process.env.NEXT_PUBLIC_LOCAL_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:4000/api"
).replace(/\/+$/, "");

export const useAssets = () => {
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const fetchAssets = async () => {
    try {
      const { apiUrl } = await resolveRuntimeConfig();
      const baseUrl = (apiUrl || DEFAULT_API_URL).replace(/\/+$/, "");
      const res = await fetch(`${baseUrl}/admin/assets`, {
        credentials: "include",
      });
      const data = await res.json();
      setAssets(data);
    } catch (err) {
      console.error("Failed to fetch assets", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssets();
  }, []);

  const filteredAssets = assets.filter((asset: any) => {
    const matchesSearch =
      asset.title?.toLowerCase().includes(search.toLowerCase()) ||
      asset.id?.toLowerCase().includes(search.toLowerCase());
    const matchesStatus =
      statusFilter === "All" || asset.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return {
    assets: filteredAssets,
    loading,
    setSearch,
    setStatusFilter,
    refresh: fetchAssets,
  };
};
