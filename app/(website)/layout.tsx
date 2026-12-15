import Image from "next/image";
import Link from "next/link";
import { billingContact } from "@/lib/billing-contact";
import { getVerifiedClient } from "./account/client-user";
import SiteNavigation from "./site-navigation";
import ServiceAssistant from "./service-assistant";
import SocialLinks, { businessWhatsAppUrl } from "./social-links";
import "./website.css";

export default async function WebsiteLayout({ children }: { children: React.ReactNode }) {
  const { email } = billingContact();
  const user = await getVerifiedClient();
  const name = user?.user_metadata.full_name ?? user?.user_metadata.name;
  const firstName = typeof name === "string" ? name.trim().split(/\s+/)[0].slice(0, 32) : "";

  return (
    <div className="website">
      <a className="site-skip" href="#main-content">Skip to content</a>
      <header className="site-header">
        <div className="site-wrap site-header-inner">
          <Link className="site-brand" href="/">
            <Image src="/brand/sz-shield.webp" width={36} height={39} alt="" />
            <span>SZ Prime Solutions</span>
          </Link>
          <nav aria-label="Main navigation">
            <Link href="/services">Services</Link>
            <Link href="/#how-it-works">How it works</Link>
            <Link href="/contact">Request a quote</Link>
            <Link className="site-account-link" href="/account">{user ? (firstName ? `My account · ${firstName}` : "My account") : "Client account"}</Link>
          </nav>
        </div>
      </header>
      <main id="main-content" tabIndex={-1}>{children}</main>
      <footer className="site-wrap site-footer">
        <div><strong>SZ Prime Solutions (Pty) Ltd</strong><p>Based in Pretoria, South Africa</p></div>
        <nav aria-label="Company links">
          <Link href="/about">About</Link>
          <Link href="/careers">Careers</Link>
          <Link href="/privacy">Privacy policy</Link>
        </nav>
        <nav aria-label="Help and access">
          <a href={`mailto:${email}`}>Email us</a>
          <Link href="/login">Staff sign in</Link>
        </nav>
        <SocialLinks />
      </footer>
      <ServiceAssistant />
      <SiteNavigation whatsappUrl={businessWhatsAppUrl} />
    </div>
  );
}
