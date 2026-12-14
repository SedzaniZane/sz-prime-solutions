"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { whatsappIcon } from "@/lib/contact-icons";

const primaryLinks = [
  { href: "/", label: "Home" },
  { href: "/services", label: "Services" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
  { href: "/account/access", label: "Sign up or log in" },
];

function linkState(pathname: string, href: string) {
  if (pathname === href) return "page";
  const section = href === "/account/access" ? "/account" : href;
  if (section !== "/" && (pathname === section || pathname.startsWith(`${section}/`))) return "location";
}

export function MainNavigation({ signedIn, accountName }: { signedIn: boolean; accountName: string }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Main navigation">
      {primaryLinks.map(({ href, label }) => (
        <Link key={href} href={href === "/account/access" && signedIn ? "/account" : href} aria-current={linkState(pathname, href)}
          className={href === "/account/access" ? "site-account-link" : undefined}>
          {href === "/account/access" && signedIn ? (accountName ? `My account · ${accountName}` : "My account") : label}
        </Link>
      ))}
    </nav>
  );
}

const dockLinks = [
  { href: "/", label: "Home", icon: "M3 10.5 12 3l9 7.5M5.5 9v11h4.25v-6h4.5v6h4.25V9" },
  { href: "/services", label: "Services", icon: "M4 7h16M4 12h16M4 17h16" },
  { href: "/account/access", label: "Account", icon: "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z" },
];

function Icon({ path }: { path: string }) {
  return (
    <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d={path} />
    </svg>
  );
}

export default function SiteNavigation({ whatsappUrl, signedIn }: { whatsappUrl: string | null; signedIn: boolean }) {
  const pathname = usePathname();
  return (
    <nav className="site-dock" aria-label="Quick links">
      <div className="site-dock-inner">
        {dockLinks.map(({ href, label, icon }) => (
          <Link key={href} href={href === "/account/access" && signedIn ? "/account" : href} aria-current={linkState(pathname, href)}>
            <Icon path={icon} />
            <span>{label}</span>
          </Link>
        ))}
        {whatsappUrl && (
          <a className="site-dock-whatsapp" href={whatsappUrl} aria-label="WhatsApp SZ Prime Solutions">
            <Icon path={whatsappIcon} />
            <span>WhatsApp</span>
          </a>
        )}
      </div>
    </nav>
  );
}
