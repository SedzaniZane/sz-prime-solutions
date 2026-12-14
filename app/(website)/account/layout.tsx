import type { Metadata } from "next";
import "./account.css";

export const metadata: Metadata = {
  title: "Client account | SZ Prime Solutions",
  robots: { index: false, follow: false },
};

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return <section className="site-wrap site-page site-prose client-portal">{children}</section>;
}
