import type { Metadata } from "next";
import "./globals.css";
import { AlertProvider } from "./integrations/Alert/AlertContext";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "https://remzic.com",
  ),
  title: {
    default: "Remzic",
    template: "%s | Remzic",
  },
  description: "Shariah-compliant real-world asset tokenization platform",
  openGraph: {
    siteName: "Remzic",
    type: "website",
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
        <AlertProvider>
          <main>{children}</main>
        </AlertProvider>
      </body>
    </html>
  );
}
