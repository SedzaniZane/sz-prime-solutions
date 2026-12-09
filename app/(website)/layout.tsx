import Image from "next/image";
import Link from "next/link";
import { billingContact } from "@/lib/billing-contact";
import SiteNavigation from "./site-navigation";
import SocialLinks, { businessWhatsAppUrl } from "./social-links";
import "./website.css";

export default function WebsiteLayout({ children }: { children: React.ReactNode }) {
  const { email } = billingContact();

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
            <Link href="/contact">Contact</Link>
            <Link className="site-account-link" href="/account">Client account</Link>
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
      <SiteNavigation whatsappUrl={businessWhatsAppUrl} />
    </div>
  );
}
