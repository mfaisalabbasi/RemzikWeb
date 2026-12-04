"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import styles from "./Dashbaord.module.css";

const TERMINAL_STATUSES = ["COMPLETED", "REJECTED"];

export function RecoveryApprovalQueue() {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    fetchPendingRecoveries();
  }, []);

  const fetchPendingRecoveries = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/recovery/admin/all`,
        {
          credentials: "include",
        },
      );
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData?.message || "Failed to load recovery queue");
      }
      const data = await res.json();
      const pending = Array.isArray(data)
        ? data.filter((req) => !TERMINAL_STATUSES.includes(req.status))
        : [];
      setRequests(pending);
    } catch (err: any) {
      console.error("Failed to load admin recovery queues", err);
      setError(err?.message || "Failed to load recovery queue");
    } finally {
      setLoading(false);
    }
  };

  const handleViewInvestor = (targetId?: string) => {
    if (!targetId) {
      alert("Associated investor ID not found on this request.");
      return;
    }

    router.push(`/admin/investors/${targetId}`);
  };

  return (
    <div className={styles.cardContainer}>
      <h3>Wallet Recovery Queue</h3>
      <p className={styles.subtext}>
        Review compliance packages and inspect profiles.
      </p>
      {loading ? (
        <p className={styles.emptyState}>Loading recovery requests...</p>
      ) : error ? (
        <p className={styles.emptyState}>{error}</p>
      ) : requests.length === 0 ? (
        <p className={styles.emptyState}>No pending recovery requests.</p>
      ) : (
        <div className={styles.list}>
          {requests.map((req) => {
            const targetInvestorId =
              req.investorProfileId || req.userId || req.user?.id;
            return (
              <div key={req.id} className={styles.queueItem}>
                <div>
                  <strong>
                    {req.referenceNumber || `#REC-${req.id.slice(0, 8)}`}
                  </strong>
                  <span className={styles.badge}>{req.status}</span>
                  {req.user?.email && (
                    <p className={styles.userEmail}>{req.user.email}</p>
                  )}
                </div>
                <button
                  className={styles.actionBtn}
                  onClick={() => handleViewInvestor(targetInvestorId)}
                >
                  View Profile & Files
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
