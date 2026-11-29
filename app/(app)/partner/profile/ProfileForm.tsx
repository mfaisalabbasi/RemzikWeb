"use client";

import styles from "./styles/ProfileForm.module.css";
import { useEffect, useState } from "react";
import { updateProfile } from "@/app/integrations/api/profile";
import { useAlert } from "@/app/integrations/Alert/AlertContext";
import { ShieldCheck, Lock, Clock, AlertCircle } from "lucide-react";

function resolveBadgeConfig(rawStatus?: string) {
  const s = String(rawStatus || "").toUpperCase();
  if (s === "VERIFIED" || s === "APPROVED" || s === "ACTIVE") {
    return {
      label: "Verified Partner",
      Icon: ShieldCheck,
    };
  }
  if (s === "REJECTED" || s === "SUSPENDED" || s === "FROZEN") {
    return {
      label: s,
      Icon: AlertCircle,
    };
  }
  return {
    label: s || "Pending Verification",
    Icon: Clock,
  };
}

export default function ProfileForm({ profile, onUpdated }: any) {
  const { showAlert } = useAlert();
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: profile?.name || "",
    companyName: profile?.companyName || "",
    email: profile?.email || "",
    phone: profile?.phone || "",
    address: profile?.address || "",
    jurisdiction: profile?.jurisdiction || "",
    currency: profile?.currency || "SAR",
  });

  useEffect(() => {
    setForm({
      name: profile?.name || "",
      companyName: profile?.companyName || "",
      email: profile?.email || "",
      phone: profile?.phone || "",
      address: profile?.address || "",
      jurisdiction: profile?.jurisdiction || "",
      currency: profile?.currency || "SAR",
    });
  }, [profile]);

  const handleChange = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;

    const trimmedName = form.name.trim();
    if (!trimmedName) {
      showAlert("error", "Account contact name cannot be empty.");
      return;
    }

    setSaving(true);
    try {
      await updateProfile({
        name: trimmedName,
        address: form.address.trim(),
      });

      showAlert("success", "Profile updated successfully");
      await onUpdated?.();
    } catch (err: any) {
      console.error(err);
      showAlert(
        "error",
        err?.response?.data?.message ||
          err?.message ||
          "Update failed. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  const { label: statusLabel, Icon: StatusIcon } = resolveBadgeConfig(
    profile?.status,
  );

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <div className={styles.formHeader}>
        <h3>Account &amp; Institutional Parameters</h3>
        <span className={styles.verifiedTag}>
          <StatusIcon size={13} /> {statusLabel}
        </span>
      </div>

      {form.companyName && (
        <div className={styles.inputGroup}>
          <label>
            Institution / Organization{" "}
            <Lock size={11} style={{ display: "inline", marginLeft: 4 }} />
          </label>
          <input
            type="text"
            value={form.companyName}
            disabled
            className={styles.disabledInput}
          />
        </div>
      )}

      <div className={styles.inputGroup}>
        <label>Primary Contact Name</label>
        <input
          type="text"
          value={form.name}
          onChange={(e) => handleChange("name", e.target.value)}
          placeholder="Enter full name"
        />
      </div>

      <div className={styles.inputGroup}>
        <label>
          Email Address{" "}
          <Lock size={11} style={{ display: "inline", marginLeft: 4 }} />
        </label>
        <input
          type="email"
          value={form.email}
          disabled
          className={styles.disabledInput}
        />
      </div>

      <div className={styles.inputGroup}>
        <label>
          Phone Number{" "}
          <Lock size={11} style={{ display: "inline", marginLeft: 4 }} />
        </label>
        <input
          type="text"
          value={form.phone}
          disabled
          className={styles.disabledInput}
        />
      </div>

      <div className={styles.inputGroup}>
        <label>Registered Address</label>
        <input
          type="text"
          value={form.address}
          onChange={(e) => handleChange("address", e.target.value)}
          placeholder="Enter physical business address"
        />
      </div>

      {(form.jurisdiction || form.currency) && (
        <div className={styles.inputGroup}>
          <label>
            Operating Jurisdiction &amp; Settlement Currency{" "}
            <Lock size={11} style={{ display: "inline", marginLeft: 4 }} />
          </label>
          <input
            type="text"
            value={[form.jurisdiction, form.currency]
              .filter(Boolean)
              .join(" • ")}
            disabled
            className={styles.disabledInput}
          />
        </div>
      )}

      <button type="submit" className={styles.submitBtn} disabled={saving}>
        {saving ? "Saving Changes..." : "Save Profile Changes"}
      </button>
    </form>
  );
}
