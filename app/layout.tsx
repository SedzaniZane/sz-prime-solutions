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
    icon: [{ url: "/brand/sz-shield.webp", type: "image/webp" }],
    shortcut: "/brand/sz-shield.webp",
    apple: "/brand/sz-shield.webp",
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
