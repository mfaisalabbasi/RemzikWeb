"use client";
import React, { useEffect, useState } from "react";
import styles from "./assets.module.css";
import { ShieldCheck, Copy, ExternalLink, Cpu } from "lucide-react";
import { resolveRuntimeConfig } from "../../../../integrations/lib/runtime-config";

interface AssetContractProps {
  asset: any;
}

export const AssetContract = ({ asset }: AssetContractProps) => {
  const [copied, setCopied] = useState(false);
  const [explorerBaseUrl, setExplorerBaseUrl] = useState<string>(
    "https://sepolia.basescan.org",
  );

  useEffect(() => {
    let active = true;
    resolveRuntimeConfig()
      .then((cfg) => {
        if (!active) return;
        if (cfg.mode === "local" || cfg.chainId === 31337) {
          setExplorerBaseUrl("");
        } else {
          setExplorerBaseUrl("https://sepolia.basescan.org");
        }
      })
      .catch(() => {
        if (active) setExplorerBaseUrl("https://sepolia.basescan.org");
      });
    return () => {
      active = false;
    };
  }, []);

  const registryHash = asset.token
    ? `TRX-${asset.token.id.slice(0, 8).toUpperCase()}`
    : `REG-${asset.id.slice(0, 8).toUpperCase()}`;
  const isLive = !!asset.token;

  const contractOrTokenAddress =
    asset.token?.contractAddress || asset.contractAddress || "";
  const explorerHref =
    explorerBaseUrl && contractOrTokenAddress
      ? `${explorerBaseUrl}/address/${contractOrTokenAddress}`
      : explorerBaseUrl || "#";

  const handleCopy = () => {
    navigator.clipboard.writeText(registryHash);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className={styles.card}>
      <div className={styles.cardHeaderInline}>
        <div className={styles.statusIndicator}>
          <div
            className={`${styles.pulse} ${isLive ? styles.pulseGreen : styles.pulseYellow}`}
          ></div>
          <span className={styles.statusText}>
            {isLive ? "ON-CHAIN" : "PROVISIONING"}
          </span>
        </div>
        <h3 className={styles.cardTitle}>Smart Registry</h3>
      </div>

      <div className={styles.contractContainer}>
        <div className={styles.hashWrapper}>
          <Cpu size={14} className={styles.hashIcon} />
          <code className={styles.hashText}>{registryHash}</code>
          <button
            onClick={handleCopy}
            className={styles.iconBtn}
            title="Copy Hash"
          >
            <Copy size={14} color={copied ? "#10b981" : "#64748b"} />
          </button>
        </div>

        <div className={styles.contractSpecs}>
          <div className={styles.specItem}>
            <ShieldCheck size={14} />
            <span>Immutable Ledger</span>
          </div>
          <a
            href={explorerHref}
            target={explorerBaseUrl ? "_blank" : undefined}
            rel={explorerBaseUrl ? "noopener noreferrer" : undefined}
            className={styles.explorerLink}
          >
            Explorer <ExternalLink size={12} />
          </a>
        </div>
      </div>
    </div>
  );
};
