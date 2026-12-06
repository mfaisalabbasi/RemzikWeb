"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import styles from "@/app/(public)/styles/GetStartedModal.module.css";
import { ShieldCheck, ArrowRight, Mail, X } from "lucide-react";

interface ModalProps {
  open: boolean;
  onClose: () => void;
}

export default function GetStartedModal({ open, onClose }: ModalProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "auto";
    return () => {
      document.body.style.overflow = "auto";
    };
  }, [open]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };

    if (open) window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, onClose]);

  if (!mounted || !open) return null;

  const handleNavigate = () => {
    onClose();
  };

  return createPortal(
    <div
      className={styles.backdrop}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <button
          className={styles.close}
          onClick={onClose}
          aria-label="Close Modal"
        >
          <X size={20} />
        </button>

        <div className={styles.badge}>
          <ShieldCheck size={14} color="#059669" />
          <span>Remzic Institutional Portal</span>
        </div>

        <h2 className={styles.heading}>Platform Access</h2>
        <p className={styles.subheading}>
          Authorized access for institutional partners, asset originators, and
          eligible participants.
        </p>

        <div className={`${styles.cards} ${styles.single}`}>
          <div className={styles.card}>
            <h3>Workspace &amp; Account Portal</h3>
            <p>
              Sign in to access your authorized workspace, or contact our team
              for institutional onboarding and asset origination inquiries.
            </p>

            <div className={styles.actions}>
              <Link
                href="/auth/login"
                onClick={handleNavigate}
                className={styles.primary}
              >
                <span>Authorized Sign In</span>
                <ArrowRight size={16} />
              </Link>

              <a
                href="mailto:contact@remzic.com?subject=Remzic%20Institutional%20Inquiry"
                onClick={handleNavigate}
                className={styles.secondary}
              >
                <Mail size={16} />
                <span>Institutional Inquiry</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
