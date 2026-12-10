import Image from "next/image";
import Link from "next/link";
import { billingContact } from "@/lib/billing-contact";
import { businessWhatsAppUrl } from "./social-links";
import { GroupCards } from "./services/group-cards";

export const metadata = { alternates: { canonical: "/" } };

export default function Home() {
  const { email } = billingContact();

  return (
    <>
      <section className="site-hero">
        <div className="site-wrap site-hero-inner">
          <div className="site-hero-copy">
            <p className="site-kicker">Based in Pretoria</p>
            <h1>Practical help for your home and business</h1>
            <p className="site-lead">SZ Prime Solutions is a Pretoria-based company that coordinates cleaning, moves, property support and business services. Start with one enquiry and we’ll help you work out what can be arranged.</p>
            <div className="site-actions">
              <Link className="site-button" href="/services">Explore services</Link>
              <Link className="site-button site-secondary" href="/contact">Get a quote</Link>
            </div>
          </div>
          <div className="site-hero-art">
            <Image
              src="/brand/service-art/services-overview.webp"
              alt=""
              width={620}
              height={480}
              unoptimized
              priority
            />
          </div>
        </div>
      </section>
      <section className="site-wrap site-section" aria-labelledby="services-heading">
        <h2 id="services-heading">How we can help</h2>
        <GroupCards />
      </section>
      <section className="site-audiences" aria-labelledby="audience-heading">
        <div className="site-wrap site-section">
          <h2 id="audience-heading">Who we help</h2>
          <div className="site-grid">
            <div><h3>Households and renters</h3><p>Tenants, students and young professionals looking for cleaning, moving or accommodation support.</p></div>
            <div><h3>Property clients</h3><p>Landlords, property managers and offices that need help preparing or maintaining spaces.</p></div>
            <div><h3>Small businesses</h3><p>Owners who need a website, clearer processes, or tools to automate repeat work.</p></div>
          </div>
          <Link href="/about">Read our story</Link>
        </div>
      </section>
      <section className="site-wrap site-section site-process" id="how-it-works">
        <h2>How it works</h2>
        <ol>
          <li><strong>Send an enquiry</strong><p>Tell us what you need, your suburb and your preferred date.</p></li>
          <li><strong>Review your quote</strong><p>We’ll confirm availability and share the scope and price if we can help.</p></li>
          <li><strong>Confirm the arrangements</strong><p>Agree the details with us before the service goes ahead.</p></li>
        </ol>
      </section>
      <section className="site-wrap site-section site-contact" id="contact">
        <h2>Get in touch</h2>
        <p>Ask for a quote or get help with an existing request.</p>
        <div className="site-actions">
          <a className="site-button" href={businessWhatsAppUrl}>Message us on WhatsApp</a>
          <Link href="/contact">Prepare an enquiry</Link>
          <a href={`mailto:${email}`}>{email}</a>
        </div>
      </section>
    </>
  );
}
