"use client";

import styles from "./styles/ProfileAvatar.module.css";
import { useRef, useState, useEffect } from "react";
import { uploadAvatar } from "@/app/integrations/api/profile";
import { useAlert } from "@/app/integrations/Alert/AlertContext";
import remzik from "../../../../public/remzik.png";
import { Camera, RefreshCw } from "lucide-react";

const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = ["image/png", "image/jpeg", "image/webp"];

export default function ProfileAvatar({ avatar, setProfile }: any) {
  const fileRef = useRef<HTMLInputElement>(null);
  const { showAlert } = useAlert();
  const activeRef = useRef(true);

  const [displaySrc, setDisplaySrc] = useState<string>(avatar || remzik.src);
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    activeRef.current = true;
    return () => {
      activeRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!isProcessing) {
      setDisplaySrc(avatar || remzik.src);
    }
  }, [avatar, isProcessing]);

  const handleUpload = async (file: File) => {
    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      showAlert("error", "Only PNG, JPG, or WEBP images are supported.");
      return;
    }

    if (file.size > MAX_AVATAR_BYTES) {
      showAlert("error", "File size must be 5MB or less.");
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    try {
      if (activeRef.current) {
        setIsProcessing(true);
        setDisplaySrc(objectUrl);
      }

      const response: any = await uploadAvatar(file);
      if (!activeRef.current) return;

      const serverUrl = response?.avatarUrl || response?.url || avatar;

      if (serverUrl) {
        setProfile((prev: any) => ({ ...prev, avatar: serverUrl }));
        const bustedUrl = `${serverUrl}${serverUrl.includes("?") ? "&" : "?"}t=${Date.now()}`;
        setDisplaySrc(bustedUrl);
      }

      showAlert("success", "Avatar updated successfully!");
    } catch (err) {
      if (!activeRef.current) return;
      console.error(err);
      setDisplaySrc(avatar || remzik.src);
      showAlert("error", "Upload failed. Please try again.");
    } finally {
      URL.revokeObjectURL(objectUrl);
      if (activeRef.current) {
        setIsProcessing(false);
        if (fileRef.current) fileRef.current.value = "";
      }
    }
  };

  return (
    <div className={styles.card}>
      <h3 className={styles.cardTitle}>Entity / Member Avatar</h3>
      <div className={styles.avatarWrapper}>
        <div className={styles.avatarContainer}>
          <img
            key={displaySrc}
            src={displaySrc || remzik.src}
            alt="Profile"
            className={styles.avatar}
            style={{ opacity: isProcessing ? 0.4 : 1 }}
          />
          {isProcessing && (
            <div className={styles.loaderOverlay}>
              <RefreshCw size={20} className={styles.spinIcon} />
              <span>Uploading...</span>
            </div>
          )}
        </div>

        <div className={styles.avatarInfo}>
          <p className={styles.avatarHint}>
            Square PNG, JPG, or WEBP under 5MB.
          </p>
          <button
            type="button"
            className={styles.uploadBtn}
            onClick={() => fileRef.current?.click()}
            disabled={isProcessing}
          >
            <Camera size={14} />{" "}
            {isProcessing ? "Uploading..." : "Change Avatar"}
          </button>
        </div>
      </div>

      <input
        type="file"
        ref={fileRef}
        hidden
        accept="image/png,image/jpeg,image/webp"
        onChange={(e) => {
          if (e.target.files?.[0]) handleUpload(e.target.files[0]);
        }}
      />
    </div>
  );
}
