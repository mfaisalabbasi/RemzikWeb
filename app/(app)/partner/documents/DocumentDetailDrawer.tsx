"use client";

import { useEffect } from "react";
import styles from "./styles/DocumentDrawer.module.css";
import {
  FiX,
  FiFileText,
  FiCalendar,
  FiTag,
  FiInfo,
  FiDownload,
  FiLayers,
} from "react-icons/fi";

interface Props {
  open: boolean;
  onClose: () => void;
  document: any;
}

function isSafeDownloadUrl(url?: unknown): url is string {
  if (typeof url !== "string") return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  try {
    const parsed = new URL(trimmed);
    return (
      parsed.protocol === "https:" ||
      parsed.protocol === "http:" ||
      parsed.protocol === "blob:"
    );
  } catch {
    return false;
  }
}

export default function DocumentDetailDrawer({
  open,
  onClose,
  document,
}: Props) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!document) return null;

  const hasValidUrl = isSafeDownloadUrl(document?.url);

  return (
    <>
      {open && <div className={styles.backdrop} onClick={onClose} />}
      <aside className={`${styles.drawer} ${open ? styles.open : ""}`}>
        <div className={styles.header}>
          <div>
            <h3>Document Details</h3>
            <span className={styles.drawerSub}>Vault Archive Record</span>
          </div>
          <button className={styles.closeBtn} onClick={onClose}>
            <FiX size={18} />
          </button>
        </div>

        <div className={styles.body}>
          <div className={styles.docTitleBox}>
            <FiFileText size={20} color="#059669" />
            <h4>{document.title}</h4>
          </div>

          {(document.assetName || document.trancheName) && (
            <div className={styles.section}>
              <span className={styles.label}>
                <FiLayers
                  size={12}
                  style={{ display: "inline", marginRight: 4 }}
                />{" "}
                Asset &amp; Tranche Scope
              </span>
              <p className={styles.val}>
                {document.assetName || "Asset"}
                {document.trancheName ? ` — ${document.trancheName}` : ""}
              </p>
            </div>
          )}

          <div className={styles.section}>
            <span className={styles.label}>
              <FiTag size={12} style={{ display: "inline", marginRight: 4 }} />{" "}
              Document Category
            </span>
            <p className={styles.val}>{document.type}</p>
          </div>

          <div className={styles.section}>
            <span className={styles.label}>Compliance Status</span>
            <p className={styles.val}>
              <span className={styles.statusPill}>
                {document.status || "Pending"}
              </span>
            </p>
          </div>

          <div className={styles.section}>
            <span className={styles.label}>
              <FiCalendar
                size={12}
                style={{ display: "inline", marginRight: 4 }}
              />{" "}
              Upload Timestamp
            </span>
            <p className={styles.monoVal}>{document.uploaded}</p>
          </div>

          <div className={styles.section}>
            <span className={styles.label}>
              <FiInfo size={12} style={{ display: "inline", marginRight: 4 }} />{" "}
              Description &amp; Notes
            </span>
            <p className={styles.descVal}>
              {document.description ||
                "No additional metadata logged for this asset document."}
            </p>
          </div>

          {hasValidUrl && (
            <div className={styles.section}>
              <a
                href={document.url.trim()}
                target="_blank"
                rel="noopener noreferrer"
                download={document.title}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
                  width: "100%",
                  padding: "10px 14px",
                  borderRadius: "8px",
                  backgroundColor: "#059669",
                  color: "#ffffff",
                  fontWeight: 600,
                  fontSize: "13px",
                  textDecoration: "none",
                }}
              >
                <FiDownload size={15} />
                Download Secure File
              </a>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
