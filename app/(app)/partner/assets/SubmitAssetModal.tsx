"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { assetSchema } from "@/app/integrations/validation/asset-schema";
import { z } from "zod";
import styles from "./styles/SubmitAssetModal.module.css";
import Alert from "@/app/integrations/Alert/Alert";
import { X } from "lucide-react";
import { submitAsset } from "@/app/integrations/api/asset";

type AssetFormData = z.infer<typeof assetSchema>;

interface Props {
  currency?: string;
  onSuccess?: () => void | Promise<void>;
  onClose: () => void;
}

const getFriendlyErrorMessage = (rawMessage: string): string => {
  const msg = rawMessage.toLowerCase();
  if (
    msg.includes("unauthorized") ||
    msg.includes("session") ||
    msg.includes("401")
  ) {
    return "Your session has expired. Please log in again to submit an asset.";
  }
  if (
    msg.includes("forbidden") ||
    msg.includes("role") ||
    msg.includes("partner") ||
    msg.includes("403")
  ) {
    return "You do not have the required partner permissions to submit assets.";
  }
  if (
    msg.includes("file") ||
    msg.includes("upload") ||
    msg.includes("document") ||
    msg.includes("size")
  ) {
    return "There was an issue with one or more uploaded files. Please check the formats and sizes.";
  }
  if (msg.includes("network") || msg.includes("failed to fetch")) {
    return "Connection error. Please check your internet connection and try again.";
  }
  return (
    rawMessage ||
    "Asset submission failed. Please check your details and try again."
  );
};

export default function SubmitAssetModal({
  currency = "SAR",
  onSuccess,
  onClose,
}: Props) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AssetFormData>({
    resolver: zodResolver(assetSchema),
  });

  const appendFiles = (
    formData: FormData,
    key: string,
    fileList?: FileList | null,
  ) => {
    if (!fileList || fileList.length === 0) return;
    Array.from(fileList).forEach((file) => {
      formData.append(key, file);
    });
  };

  const onSubmit = async (data: AssetFormData) => {
    setError("");
    setSuccess("");

    if (!data.galleryImages || data.galleryImages.length === 0) {
      setError("Please upload at least one property image.");
      return;
    }
    if (!data.legalDocuments || data.legalDocuments.length === 0) {
      setError("Please upload ownership / legal diligence documents.");
      return;
    }
    if (!data.financialDocuments || data.financialDocuments.length === 0) {
      setError("Please upload valuation / financial diligence documents.");
      return;
    }

    setSubmitting(true);

    try {
      const formData = new FormData();
      formData.append("title", data.title.trim());
      formData.append("type", data.type);
      formData.append("description", data.description.trim());
      formData.append("totalValue", String(data.totalValue));

      if (data.location?.trim()) {
        formData.append("location", data.location.trim());
      }
      if (
        data.rentalIncome !== undefined &&
        data.rentalIncome !== null &&
        String(data.rentalIncome).trim() !== ""
      ) {
        formData.append("rentalIncome", String(data.rentalIncome));
      }
      if (
        data.assetSize !== undefined &&
        data.assetSize !== null &&
        String(data.assetSize).trim() !== ""
      ) {
        formData.append("assetSize", String(data.assetSize));
      }

      appendFiles(formData, "galleryImages", data.galleryImages);
      appendFiles(formData, "legalDocuments", data.legalDocuments);
      appendFiles(formData, "financialDocuments", data.financialDocuments);
      appendFiles(formData, "otherDocuments", data.otherDocuments);

      await submitAsset(formData);

      if (onSuccess) {
        await onSuccess();
      }

      setSuccess(
        "Real-estate asset submitted for due diligence. Once approved, you can structure investment products against it.",
      );
      setTimeout(() => {
        onClose();
      }, 1200);
    } catch (err: any) {
      console.error("Asset Submission Error:", err);
      const serverMsg =
        err.response?.data?.message || err.message || "Submission error";
      setError(getFriendlyErrorMessage(serverMsg));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.overlay}>
      <div className={styles.modal}>
        <div className={styles.header}>
          <div>
            <h3>Onboard Real-Estate Asset</h3>
            <span className={styles.modalSub}>
              Register property profile, valuation &amp; diligence records
              (yield, offering structure, and token supply are configured per
              investment product)
            </span>
          </div>
          <button className={styles.closeBtn} onClick={onClose} type="button">
            <X size={18} />
          </button>
        </div>

        <div className={styles.stickyAlertContainer}>
          {error && (
            <Alert type="error" message={error} onClose={() => setError("")} />
          )}
          {success && (
            <Alert
              type="success"
              message={success}
              onClose={() => setSuccess("")}
            />
          )}
        </div>

        <form className={styles.form} onSubmit={handleSubmit(onSubmit)}>
          <div className={styles.formGrid}>
            <label>
              Property / Asset Title
              <input
                {...register("title")}
                placeholder="e.g. Commercial Tower — North District"
              />
              {errors.title && (
                <span className={styles.error}>{errors.title.message}</span>
              )}
            </label>

            <label>
              Property Type
              <select {...register("type")}>
                <option value="">Select Category</option>
                <option value="RESIDENTIAL">Residential</option>
                <option value="COMMERCIAL">Commercial</option>
                <option value="INDUSTRIAL">Industrial</option>
              </select>
              {errors.type && (
                <span className={styles.error}>{errors.type.message}</span>
              )}
            </label>
          </div>

          <label>
            Property Summary &amp; Due Diligence Notes
            <textarea
              {...register("description")}
              placeholder="Summarize property fundamentals, occupancy, and diligence readiness..."
            />
            {errors.description && (
              <span className={styles.error}>{errors.description.message}</span>
            )}
          </label>

          <div className={styles.formGrid}>
            <label>
              Appraised / Total Asset Value ({currency})
              <input
                type="number"
                {...register("totalValue")}
                placeholder="5000000"
              />
              {errors.totalValue && (
                <span className={styles.error}>
                  {errors.totalValue.message}
                </span>
              )}
            </label>

            <label>
              Location
              <input
                {...register("location")}
                placeholder="Financial District, Metro City"
              />
              {errors.location && (
                <span className={styles.error}>{errors.location.message}</span>
              )}
            </label>
          </div>

          <div className={styles.formGrid}>
            <label>
              Annual Gross Income ({currency})
              <input
                type="number"
                {...register("rentalIncome")}
                placeholder="350000"
              />
              {errors.rentalIncome && (
                <span className={styles.error}>
                  {errors.rentalIncome.message}
                </span>
              )}
            </label>

            <label>
              Gross Area (sqft)
              <input
                type="number"
                {...register("assetSize")}
                placeholder="12500"
              />
              {errors.assetSize && (
                <span className={styles.error}>{errors.assetSize.message}</span>
              )}
            </label>
          </div>

          <div className={styles.fileSectionTitle}>
            Property &amp; Diligence Documentation
          </div>

          <div className={styles.fileGrid}>
            <label className={styles.fileBox}>
              <span>Property Images *</span>
              <input type="file" multiple {...register("galleryImages")} />
            </label>

            <label className={styles.fileBox}>
              <span>Title &amp; Legal Docs *</span>
              <input type="file" multiple {...register("legalDocuments")} />
            </label>

            <label className={styles.fileBox}>
              <span>Valuation &amp; Financials *</span>
              <input type="file" multiple {...register("financialDocuments")} />
            </label>

            <label className={styles.fileBox}>
              <span>Additional Diligence Docs</span>
              <input type="file" multiple {...register("otherDocuments")} />
            </label>
          </div>

          <button
            type="submit"
            className={styles.submitBtn}
            disabled={submitting}
          >
            {submitting ? "Submitting Asset..." : "Submit Asset for Diligence"}
          </button>
        </form>
      </div>
    </div>
  );
}
