import Image from "next/image";
import Link from "next/link";
import { billingContact } from "@/lib/billing-contact";

export const metadata = { alternates: { canonical: "/" } };

const categories = [
  { id: "home", name: "Home & moving", detail: "Cleaning, move-in and move-out support, and accommodation enquiries." },
  { id: "property", name: "Property & facilities", detail: "Facilities support and help finding a service provider." },
  { id: "business", name: "Business & technology", detail: "Websites, automation and practical support for small businesses." },
];

export default function Home() {
  const { email, whatsappUrl } = billingContact();

  return (
    <>
      <section className="site-hero">
        <div className="site-wrap site-hero-inner">
          <div className="site-hero-copy">
            <p className="site-kicker">Based in Pretoria</p>
            <h1>Practical help for your home and business</h1>
            <p className="site-lead">Need a clean before you move, help with a property, or support for your business? Tell us what you need and we’ll confirm what we can arrange.</p>
            <div className="site-actions">
              <a className="site-button" href={whatsappUrl ?? `mailto:${email}?subject=Quote%20enquiry`}>
                {whatsappUrl ? "Enquire on WhatsApp" : "Request a quote by email"}
              </a>
              <Link className="site-button site-secondary" href="/contact">Prepare an enquiry</Link>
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
        <div className="site-grid">
          {categories.map(({ id, name, detail }) => (
            <article className={`site-card site-category site-category-${id}`} key={id}>
              <div className="site-category-art">
                <Image src={`/brand/service-art/${id}.webp`} width={300} height={300} alt="" unoptimized />
              </div>
              <h3>{name}</h3>
              <p>{detail}</p>
              <Link href={`/services#${id}`}>Explore {name.toLowerCase()}</Link>
            </article>
          ))}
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
          {whatsappUrl && <a className="site-button" href={whatsappUrl}>Message us on WhatsApp</a>}
          <Link href="/contact">Prepare an enquiry</Link>
          <a href={`mailto:${email}`}>{email}</a>
        </div>
      </section>
    </>
  );
}
