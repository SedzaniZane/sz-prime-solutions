import "./globals.css";
import type { Metadata, Viewport } from "next";
import { siteOrigin } from "@/lib/site-url";

// Dynamic rendering is required so every HTML response gets fresh CSP nonces.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
  title: "SZ Prime Solutions",
  description: "Enquire about cleaning, moving, property and business support from SZ Prime Solutions in Pretoria.",
  icons: {
    icon: [{ url: "/favicon.png", type: "image/png", sizes: "192x192" }],
    shortcut: "/favicon.png",
    apple: [{ url: "/favicon.png", sizes: "192x192" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-ZA">
      <body>{children}</body>
    </html>
  );
}
