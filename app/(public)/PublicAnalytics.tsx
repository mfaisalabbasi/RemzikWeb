"use client";

import { useEffect, useState } from "react";
import Script from "next/script";

const GA_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;

export function PublicAnalytics() {
  const [consentGranted, setConsentGranted] = useState(false);

  useEffect(() => {
    const readConsent = () => {
      const saved = window.localStorage.getItem("remzik_analytics_consent");
      setConsentGranted(saved === "granted");
    };

    readConsent();
    window.addEventListener("remzik:consent-updated", readConsent);
    return () =>
      window.removeEventListener("remzik:consent-updated", readConsent);
  }, []);

  if (!GA_ID || !consentGranted) return null;

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
        strategy="afterInteractive"
      />
      <Script id="remzik-ga4" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('consent', 'default', {
            analytics_storage: 'denied',
            ad_storage: 'denied'
          });
          gtag('consent', 'update', {
            analytics_storage: 'granted'
          });
          gtag('config', '${GA_ID}', { anonymize_ip: true });
        `}
      </Script>
    </>
  );
}
