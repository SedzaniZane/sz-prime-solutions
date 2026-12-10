import Image from "next/image";
import Link from "next/link";
import { billingContact } from "@/lib/billing-contact";
import SiteNavigation, { MainNavigation } from "./site-navigation";
import { serviceGroups } from "./services/catalog";
import PrivacyNoticeLink from "./privacy-notice-link";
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
          <MainNavigation />
        </div>
      </header>
      <main id="main-content" tabIndex={-1}>{children}</main>
      <footer className="site-wrap site-footer">
        <div><strong>SZ Prime Solutions (Pty) Ltd</strong><p>Based in Pretoria, South Africa</p></div>
        <nav aria-label="Service areas">
          <h2>Services</h2>
          {serviceGroups.map(({ slug, title }) => <Link key={slug} href={`/services/${slug}`}>{title}</Link>)}
        </nav>
        <nav aria-label="Company links">
          <h2>Company</h2>
          <Link href="/about">About</Link>
          <Link href="/careers">Careers</Link>
          <PrivacyNoticeLink>Privacy &amp; cookies</PrivacyNoticeLink>
        </nav>
        <nav aria-label="Help and access">
          <h2>Help & access</h2>
          <Link href="/#how-it-works">How it works</Link>
          <a href={`mailto:${email}`}>Email us</a>
          <Link href="/account/access">Account options</Link>
        </nav>
        <SocialLinks />
      </footer>
      <SiteNavigation whatsappUrl={businessWhatsAppUrl} />
    </div>
  );
}
