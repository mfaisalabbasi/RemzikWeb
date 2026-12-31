import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AlertProvider } from "./integrations/Alert/AlertContext";
import { OrganizationAndWebsiteJsonLd } from "./components/JsonLd";

const SITE_URL = "https://www.remzic.com";
const DESCRIPTION =
  "Remzic is a global real-world asset investment and tokenization platform connecting assets, financial institutions, and investors through technology built around Islamic finance principles.";

// Add only live, official, publicly owned Remzic profile URLs.
const VERIFIED_SAME_AS: string[] = [
  // "https://www.linkedin.com/company/remzic/",
  // "https://x.com/remzic",
];

export const viewport: Viewport = {
  themeColor: "#06140f",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Remzic | Real-World Asset Investment & Tokenization",
    template: "%s | Remzic",
  },
  description: DESCRIPTION,
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    apple: [{ url: "/icon.svg", type: "image/svg+xml" }],
  },
  openGraph: {
    title: "Remzic | Real-World Asset Investment & Tokenization",
    description: DESCRIPTION,
    url: SITE_URL,
    siteName: "Remzic",
    type: "website",
    locale: "en_US",
    // images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "Remzic" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Remzic | Real-World Asset Investment & Tokenization",
    description: DESCRIPTION,
    // images: ["/og-image.png"],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body suppressHydrationWarning={true}>
        <OrganizationAndWebsiteJsonLd sameAs={VERIFIED_SAME_AS} />
        <AlertProvider>
          <main>{children}</main>
        </AlertProvider>
      </body>
    </html>
  );
}
