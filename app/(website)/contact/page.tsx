import Breadcrumbs from "../breadcrumbs";
import Link from "next/link";
import { billingContact } from "@/lib/billing-contact";
import { services } from "../services/catalog";
import { getVerifiedClient } from "../account/client-user";
import QuoteRequestForm from "../account/requests/form";
import { randomUUID } from "node:crypto";
import QuoteEnquiry from "./quote-enquiry";

export const metadata = {
  alternates: { canonical: "/contact" },
  title: "Get a quote or contact us | SZ Prime Solutions",
  description: "Prepare a service enquiry in WhatsApp or email, or get help with an existing SZ Prime Solutions request.",
};

export default async function ContactPage({ searchParams }: {
  searchParams: Promise<{ service?: string | string[]; channel?: string }>;
}) {
  const { service, channel } = await searchParams;
  const initial = services.find(({ slug }) => slug === service)?.slug ?? "";
  const { email, whatsappUrl } = billingContact();
  const user = await getVerifiedClient();

  return (
    <div className="site-wrap site-page">
      <Breadcrumbs current="Contact" />
      <h1>Get a quote</h1>
      <p className="site-lead">Tell us what you need and where. We’ll check availability and discuss the next steps.</p>
      <div className="site-contact-grid">
        {user && channel !== "message" ? <QuoteRequestForm key={initial} initial={initial} requestKey={randomUUID()} /> : (
          <QuoteEnquiry key={initial} initial={initial} email={email} whatsappUrl={whatsappUrl}
            options={services.map(({ slug, name }) => ({ slug, name }))} />
        )}
        <aside className="site-card" aria-labelledby="contact-support">
          <h2 id="contact-support">Already have a request?</h2>
          <p>Include your reference number when you contact us about an existing service, quote or invoice.</p>
          <a className="site-email-link" href={`mailto:${email}`}>{email}</a>
          {user && channel !== "message" && <Link href={`/contact?channel=message${initial ? `&service=${initial}` : ""}`}>Use WhatsApp or email instead</Link>}
          <Link href="/services">Browse services</Link>
        </aside>
      </div>
    </div>
  );
}
