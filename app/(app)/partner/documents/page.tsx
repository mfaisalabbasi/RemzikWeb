"use client";

import { useEffect, useMemo, useState } from "react";
import styles from "./styles/Documents.module.css";
import DocumentsFilter from "./DocumentsFilter";
import DocumentCard from "./DocumentCard";
import DocumentDetailDrawer from "./DocumentDetailDrawer";
import { getPartnerDocuments } from "@/app/integrations/api/asset";

function inferAssetName(doc: any): string {
  if (typeof doc?.assetName === "string" && doc.assetName.trim()) {
    return doc.assetName.trim();
  }
  if (typeof doc?.asset === "string" && doc.asset.trim()) {
    return doc.asset.trim();
  }
  const title = String(doc?.title || "");
  const match = title.match(
    /^(.+?)\s+(?:Legal Doc|Financial|Certificate)\s+\d+$/i,
  );
  return match ? match[1].trim() : "";
}

export default function PartnerDocumentsPage() {
  const [documents, setDocuments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [assetFilter, setAssetFilter] = useState("");
  const [selectedDoc, setSelectedDoc] = useState<any>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    let active = true;
    const fetchDocs = async () => {
      setLoading(true);
      try {
        const res = await getPartnerDocuments();
        if (!active) return;
        const list = Array.isArray(res)
          ? res
          : Array.isArray((res as any)?.data)
            ? (res as any).data
            : [];
        setDocuments(
          list.map((doc: any) => ({
            ...doc,
            assetName: inferAssetName(doc),
          })),
        );
      } catch (err) {
        console.error(err);
        if (active) setDocuments([]);
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchDocs();
    return () => {
      active = false;
    };
  }, []);

  const assetOptions = useMemo(() => {
    const set = new Set<string>();
    for (const doc of documents) {
      if (doc.assetName) set.add(doc.assetName);
    }
    return Array.from(set);
  }, [documents]);

  const filteredDocs = documents.filter((doc) => {
    const q = search.toLowerCase();
    const matchesSearch =
      !q ||
      String(doc.title || "")
        .toLowerCase()
        .includes(q) ||
      String(doc.assetName || "")
        .toLowerCase()
        .includes(q) ||
      String(doc.trancheName || "")
        .toLowerCase()
        .includes(q);
    const matchesType = typeFilter ? doc.type === typeFilter : true;
    const matchesStatus = statusFilter
      ? String(doc.status || "").toLowerCase() === statusFilter.toLowerCase()
      : true;
    const matchesAsset = assetFilter ? doc.assetName === assetFilter : true;
    return matchesSearch && matchesType && matchesStatus && matchesAsset;
  });

  const handleCardClick = (doc: any) => {
    setSelectedDoc(doc);
    setDrawerOpen(true);
  };

  return (
    <div className={styles.wrapper}>
      <h2 className={styles.pageTitle}>Documents</h2>

      <DocumentsFilter
        search={search}
        onSearchChange={setSearch}
        typeFilter={typeFilter}
        onTypeChange={setTypeFilter}
        statusFilter={statusFilter}
        onStatusChange={setStatusFilter}
        assetFilter={assetFilter}
        onAssetChange={setAssetFilter}
        assetOptions={assetOptions}
      />

      <div className={styles.documentsGrid}>
        {loading ? (
          <p>Loading compliance documents...</p>
        ) : filteredDocs.length > 0 ? (
          filteredDocs.map((doc) => (
            <DocumentCard
              key={doc.id}
              document={doc}
              onClick={() => handleCardClick(doc)}
            />
          ))
        ) : (
          <p>No documents found.</p>
        )}
      </div>

      <DocumentDetailDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        document={selectedDoc}
      />
    </div>
  );
}
