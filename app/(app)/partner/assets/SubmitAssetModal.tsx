"use client";

import { useState, useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  assetSchema,
  type AssetFormInput,
  type AssetFormOutput,
} from "@/app/integrations/validation/asset-schema";
import styles from "./styles/SubmitAssetModal.module.css";
import Alert from "@/app/integrations/Alert/Alert";
import { X } from "lucide-react";
import { submitAsset } from "@/app/integrations/api/asset";

interface Props {
  currency?: string;
  onSuccess?: () => void | Promise<void>;
  onClose: () => void;
}

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB per file

const extractApiErrorMessage = (
  err: unknown,
): { status?: number; message: string } => {
  const anyErr = err as any;
  const status: number | undefined = anyErr?.response?.status ?? anyErr?.status;
  const rawMessage =
    anyErr?.response?.data?.message ?? anyErr?.data?.message ?? anyErr?.message;

  if (Array.isArray(rawMessage)) {
    return {
      status,
      message: rawMessage.filter(Boolean).join(" • ") || "Validation error.",
    };
  }
  if (typeof rawMessage === "string" && rawMessage.trim()) {
    return { status, message: rawMessage.trim() };
  }
  return {
    status,
    message:
      "Asset submission failed. Please check your details and try again.",
  };
};

const formatAlertError = (err: unknown): string => {
  const { status, message } = extractApiErrorMessage(err);
  const lower = message.toLowerCase();

  if (
    status === 401 ||
    lower.includes("unauthorized") ||
    lower.includes("session")
  ) {
    return "Your session has expired. Please sign in again before submitting an asset.";
  }

  if (
    status === 403 ||
    lower.includes("kyc") ||
    lower.includes("partner") ||
    lower.includes("verification") ||
    lower.includes("organization") ||
    lower.includes("role") ||
    lower.includes("forbidden")
  ) {
    return message;
  }

  if (status === 400) {
    return message;
  }

  if (
    lower.includes("file") ||
    lower.includes("upload") ||
    lower.includes("document") ||
    lower.includes("size")
  ) {
    return message.includes("5mb") || message.includes("file")
      ? message
      : "One or more uploaded files exceed the 5MB limit or have an unsupported format.";
  }

  if (lower.includes("network") || lower.includes("failed to fetch")) {
    return "Connection error. Please check your network connection and try again.";
  }

  return message;
};

export default function SubmitAssetModal({
  currency = "SAR",
  onSuccess,
  onClose,
}: Props) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const alertRef = useRef<HTMLDivElement | null>(null);
  const activeRef = useRef(true);

  useEffect(() => {
    activeRef.current = true;
    return () => {
      activeRef.current = false;
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (error || success) {
      alertRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    }
  }, [error, success]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AssetFormInput, unknown, AssetFormOutput>({
    resolver: zodResolver(assetSchema),
  });

  const validateFiles = (
    fileList: FileList | null | undefined,
    label: string,
    required: boolean,
  ): string | null => {
    if (!fileList || fileList.length === 0) {
      return required ? `Please upload at least one ${label}.` : null;
    }
    if (fileList.length > 10) {
      return `Maximum 10 files allowed for ${label}.`;
    }
    for (const file of Array.from(fileList)) {
      if (file.size > MAX_FILE_SIZE_BYTES) {
        return `"${file.name}" exceeds the 5MB maximum file size limit.`;
      }
    }
    return null;
  };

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

  const onSubmit = async (data: AssetFormOutput) => {
    setError("");
    setSuccess("");

    const validationError =
      validateFiles(data.galleryImages, "property image", true) ||
      validateFiles(
        data.legalDocuments,
        "ownership / legal diligence document",
        true,
      ) ||
      validateFiles(
        data.financialDocuments,
        "valuation / financial diligence document",
        true,
      ) ||
      validateFiles(
        data.otherDocuments,
        "additional diligence document",
        false,
      );

    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);

    try {
      const formData = new FormData();
      formData.append("title", data.title.trim());
      formData.append("type", data.type);
      formData.append("description", data.description.trim());
      formData.append("totalValue", String(Number(data.totalValue)));

      if (data.location?.trim()) {
        formData.append("location", data.location.trim());
      }
      if (
        data.rentalIncome !== undefined &&
        data.rentalIncome !== null &&
        String(data.rentalIncome).trim() !== ""
      ) {
        formData.append("rentalIncome", String(Number(data.rentalIncome)));
      }
      if (
        data.assetSize !== undefined &&
        data.assetSize !== null &&
        String(data.assetSize).trim() !== ""
      ) {
        formData.append("assetSize", String(Number(data.assetSize)));
      }

      appendFiles(formData, "galleryImages", data.galleryImages);
      appendFiles(formData, "legalDocuments", data.legalDocuments);
      appendFiles(formData, "financialDocuments", data.financialDocuments);
      appendFiles(formData, "otherDocuments", data.otherDocuments);

      await submitAsset(formData);

      if (onSuccess) {
        await onSuccess();
      }

      if (!activeRef.current) return;
      setSuccess(
        "Real-estate asset submitted for due diligence. Once approved, you can structure investment products against it.",
      );
      closeTimerRef.current = setTimeout(() => {
        if (activeRef.current) onClose();
      }, 1200);
    } catch (err: unknown) {
      if (activeRef.current) {
        console.error("Asset Submission Error:", err);
        setError(formatAlertError(err));
      }
    } finally {
      if (activeRef.current) {
        setSubmitting(false);
      }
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

        <div ref={alertRef} className={styles.stickyAlertContainer}>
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
                step="any"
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
                step="any"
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
                step="any"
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
