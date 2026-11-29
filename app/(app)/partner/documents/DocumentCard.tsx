"use client";

import styles from "./styles/DocumentCard.module.css";
import { FiDownload, FiFileText, FiLock } from "react-icons/fi";

interface Props {
  document: any;
  onClick: () => void;
}

export default function DocumentCard({ document, onClick }: Props) {
  const statusClassMap: Record<string, string> = {
    Pending: styles.statusPending,
    Approved: styles.statusApproved,
    Rejected: styles.statusRejected,
    Submitted: styles.statusSubmitted,
  };

  const hasValidUrl =
    typeof document?.url === "string" && document.url.trim().length > 0;

  return (
    <div className={styles.card} onClick={onClick}>
      <div className={styles.header}>
        <div className={styles.titleWrapper}>
          <FiFileText size={16} className={styles.fileIcon} />
          <div>
            <h4 className={styles.title}>{document.title}</h4>
            {(document.assetName || document.trancheName) && (
              <span
                style={{
                  display: "block",
                  fontSize: "11px",
                  color: "#059669",
                  fontWeight: 600,
                  marginTop: "2px",
                }}
              >
                {document.assetName}
                {document.trancheName ? ` • ${document.trancheName}` : ""}
              </span>
            )}
          </div>
        </div>
        <span
          className={`${styles.status} ${statusClassMap[document.status] || styles.statusPending}`}
        >
          {document.status || "Pending"}
        </span>
      </div>

      <div className={styles.metaRow}>
        <span className={styles.typeTag}>{document.type}</span>
        <span className={styles.uploaded}>Uploaded: {document.uploaded}</span>
      </div>

      {hasValidUrl ? (
        <a
          href={document.url}
          target="_blank"
          rel="noopener noreferrer"
          download={document.title}
          className={styles.downloadBtn}
          onClick={(e) => {
            e.stopPropagation();
          }}
        >
          <FiDownload size={14} />
          Download Secure File
        </a>
      ) : (
        <span
          className={styles.downloadBtn}
          style={{ opacity: 0.55, cursor: "not-allowed" }}
          onClick={(e) => e.stopPropagation()}
        >
          <FiLock size={14} />
          File Unavailable
        </span>
      )}
    </div>
  );
}
