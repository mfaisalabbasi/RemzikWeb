"use client";

import { Suspense, useEffect, useState } from "react";
import Script from "next/script";
import { usePathname, useSearchParams } from "next/navigation";

const GA_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim();
const CONSENT_KEY = "remzik_analytics_consent";
const CONSENT_EVENT = "remzik:consent-updated";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

function isValidGaId(id?: string): id is string {
  return Boolean(id && /^G-[A-Z0-9]+$/i.test(id));
}

export function trackPublicEvent(
  eventName: string,
  params?: Record<string, string | number | boolean>,
) {
  if (typeof window === "undefined") return;
  if (window.localStorage.getItem(CONSENT_KEY) !== "granted") return;
  if (typeof window.gtag !== "function") return;

  window.gtag("event", eventName, params ?? {});
}

interface AnalyticsPageTrackerProps {
  gaId: string;
  enabled: boolean;
}

function AnalyticsPageTracker({ gaId, enabled }: AnalyticsPageTrackerProps) {
  const pathname = usePathname() ?? "/";
  const searchParams = useSearchParams();
  const query = searchParams?.toString() ?? "";

  useEffect(() => {
    if (!enabled || typeof window.gtag !== "function") return;

    const pagePath = query ? `${pathname}?${query}` : pathname;

    window.gtag("config", gaId, {
      page_path: pagePath,
      anonymize_ip: true,
    });
  }, [enabled, gaId, pathname, query]);

  return null;
}

export function PublicAnalytics() {
  const [consentGranted, setConsentGranted] = useState(false);
  const [scriptReady, setScriptReady] = useState(false);

  useEffect(() => {
    const readConsent = () => {
      try {
        const saved = window.localStorage.getItem(CONSENT_KEY);
        setConsentGranted(saved === "granted");
      } catch {
        setConsentGranted(false);
      }
    };

    readConsent();
    window.addEventListener(CONSENT_EVENT, readConsent);
    return () => window.removeEventListener(CONSENT_EVENT, readConsent);
  }, []);

  const gaId = GA_ID;
  if (!isValidGaId(gaId) || !consentGranted) return null;

  return (
    <>
      <Suspense fallback={null}>
        <AnalyticsPageTracker gaId={gaId} enabled={scriptReady} />
      </Suspense>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
        strategy="afterInteractive"
        onLoad={() => setScriptReady(true)}
      />
      <Script id="remzik-ga4-init" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){window.dataLayer.push(arguments);}
          window.gtag = window.gtag || gtag;
          gtag('js', new Date());
          gtag('consent', 'default', {
            analytics_storage: 'denied',
            ad_storage: 'denied',
            ad_user_data: 'denied',
            ad_personalization: 'denied'
          });
          gtag('consent', 'update', {
            analytics_storage: 'granted'
          });
          gtag('config', '${gaId}', {
            anonymize_ip: true,
            send_page_view: false
          });
        `}
      </Script>
    </>
  );
}
