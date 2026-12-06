"use client";

import React, { useState } from "react";
import GetStartedModal from "./GetStartedModal";
import styles from "@/app/(public)/styles/GetStartedCTA.module.css";

export default function GetStartedCTA() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button className={styles.button} onClick={() => setOpen(true)}>
        <span>Platform Access</span>
      </button>

      <GetStartedModal open={open} onClose={() => setOpen(false)} />
    </>
  );
}
