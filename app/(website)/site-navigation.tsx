"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { services as serviceCatalog } from "./services/catalog";
import { whatsappIcon } from "@/lib/contact-icons";

const home = { href: "/", label: "Home" };
const services = { href: "/services", label: "Services" };
const pages = [
  home,
  services,
  { href: "/contact", label: "Request a quote" },
  { href: "/about", label: "About" },
  { href: "/careers", label: "Careers" },
  { href: "/privacy", label: "Privacy policy" },
];

const servicePages = serviceCatalog.map(({ slug, name }) => ({ href: `/services/${slug}`, label: name }));

const icons = {
  home: "M3 10.5 12 3l9 7.5M5.5 9v11h4.25v-6h4.5v6h4.25V9",
  back: "M20 12H4m7-7-7 7 7 7",
  next: "M4 12h16m-7-7 7 7-7 7",
  whatsapp: whatsappIcon,
};

function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d={icons[name]} />
    </svg>
  );
}

function PageStep({ direction, page }: {
  direction: "back" | "next";
  page: (typeof pages)[number] | undefined;
}) {
  const label = direction === "back" ? "Back" : "Next";
  if (!page) {
    return (
      <button type="button" disabled>
        <Icon name={direction} />
        <span>{label}</span>
      </button>
    );
  }

  return (
    <Link href={page.href} rel={direction === "back" ? "prev" : "next"}
      aria-label={`${label}: ${page.label}`} title={page.label}>
      <Icon name={direction} />
      <span>{label}</span>
    </Link>
  );
}

export default function SiteNavigation({ whatsappUrl }: { whatsappUrl: string | null }) {
  const pathname = usePathname();
  const index = pages.findIndex(({ href }) => href === pathname);
  const serviceIndex = servicePages.findIndex(({ href }) => href === pathname);
  const previous = serviceIndex >= 0 ? servicePages[serviceIndex - 1] ?? services
    : index < 0 ? home : pages[index - 1];
  const next = serviceIndex >= 0 ? servicePages[serviceIndex + 1] ?? services
    : index < 0 ? services : pages[index + 1];

  return (
    <nav className="site-dock" aria-label="Page navigation">
      <div className="site-dock-inner">
        <Link href="/" aria-current={pathname === "/" ? "page" : undefined}>
          <Icon name="home" />
          <span>Home</span>
        </Link>
        <PageStep direction="back" page={previous} />
        <PageStep direction="next" page={next} />
        {whatsappUrl && (
          <a className="site-dock-whatsapp" href={whatsappUrl} aria-label="WhatsApp SZ Prime Solutions">
            <Icon name="whatsapp" />
            <span>WhatsApp</span>
          </a>
        )}
      </div>
    </nav>
  );
}
