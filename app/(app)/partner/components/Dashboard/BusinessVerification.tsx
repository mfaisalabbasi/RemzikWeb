"use client";

import { useState } from "react";
import styles from "./styles/BusinessVerification.module.css";
import { uploadBusinessDocs } from "@/app/integrations/api/partner";

interface Props {
  status: string;
  jurisdiction?: string;
  onSuccess?: () => void;
}

export default function BusinessVerification({
  status = "UNVERIFIED",
  jurisdiction = "SA",
  onSuccess,
}: Props) {
  const [files, setFiles] = useState<{ cr: File | null; tax: File | null }>({
    cr: null,
    tax: null,
  });
  const [isUploading, setIsUploading] = useState(false);

  const normalizedJurisdiction = (jurisdiction || "SA").toUpperCase();
  const isSaudi =
    normalizedJurisdiction === "SA" ||
    normalizedJurisdiction === "SAUDI ARABIA" ||
    normalizedJurisdiction === "KSA";

  const primaryDocLabel = isSaudi
    ? "Commercial Registration (CR)"
    : "Corporate / Commercial Registry";
  const primaryDocPlaceholder = isSaudi
    ? "Click to upload CR (PDF/Image)"
    : "Click to upload Registry Doc (PDF/Image)";

  const secondaryDocLabel = isSaudi
    ? "VAT / Tax Certificate"
    : "Tax / Fiscal Registration Certificate";
  const secondaryDocPlaceholder = isSaudi
    ? "Click to upload Tax Cert"
    : "Click to upload Tax Certificate";

  const handleUpload = async () => {
    if (!files.cr && !files.tax) {
      return alert("Please select at least one document to update.");
    }

    setIsUploading(true);
    try {
      const formData = new FormData();
      if (files.cr) formData.append("crDocument", files.cr);
      if (files.tax) formData.append("taxDocument", files.tax);

      await uploadBusinessDocs(formData);
      alert(
        "Institutional verification documents submitted. Review status is now pending.",
      );

      setFiles({ cr: null, tax: null });
      if (onSuccess) onSuccess();
    } catch (err: any) {
      alert(err.message || "Failed to upload documents");
    } finally {
      setIsUploading(false);
    }
  };

  const normalizedStatus = (status || "UNVERIFIED").toUpperCase();
  const isVerified = normalizedStatus === "VERIFIED";
  const badgeClass =
    normalizedStatus === "VERIFIED"
      ? styles.verified
      : normalizedStatus === "PENDING"
        ? styles.pending
        : styles.unverified;

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.titleGroup}>
          <h2>Institutional Business Verification</h2>
          <p>
            {isVerified
              ? "Organization verification is confirmed. You can structure and submit assets under applicable review rules."
              : "Submit organization registration and tax documents so compliance can verify institutional status."}
          </p>
        </div>
        <span className={`${styles.statusBadge} ${badgeClass || ""}`}>
          {normalizedStatus}
        </span>
      </div>

      {!isVerified && (
        <>
          <div className={styles.uploadGrid}>
            <div className={styles.uploadBox}>
              <label>{primaryDocLabel}</label>
              <div className={styles.dropZone}>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={(e) =>
                    setFiles({ ...files, cr: e.target.files?.[0] || null })
                  }
                />
                <span>{files.cr ? files.cr.name : primaryDocPlaceholder}</span>
              </div>
            </div>

            <div className={styles.uploadBox}>
              <label>{secondaryDocLabel}</label>
              <div className={styles.dropZone}>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={(e) =>
                    setFiles({ ...files, tax: e.target.files?.[0] || null })
                  }
                />
                <span>
                  {files.tax ? files.tax.name : secondaryDocPlaceholder}
                </span>
              </div>
            </div>
          </div>

          <button
            className={styles.submitBtn}
            onClick={handleUpload}
            disabled={isUploading}
          >
            {isUploading ? "Uploading..." : "Submit for Verification"}
          </button>
        </>
      )}
    </div>
  );
}
