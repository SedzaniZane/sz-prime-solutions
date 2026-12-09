import Link from "next/link";
import { serviceGroups } from "./catalog";
import { ServiceEnquiry } from "./enquiry";

export const metadata = { title: "Services | SZ Prime Solutions", alternates: { canonical: "/services" } };

export default function Services() {
  return (
    <div className="site-wrap site-page">
      <h1>Services</h1>
      <p className="site-lead">Ask us about the service you need. We’ll confirm availability and coverage for your location.</p>
      {serviceGroups.map(({ id, title, services }) => (
        <section key={id} id={id} className="site-section">
          <h2>{title}</h2>
          <div className="site-grid">
            {services.map((service) => (
              <article className="site-card" key={service.slug}>
                <h3>{service.name}</h3>
                <p>{service.detail}</p>
                <div className="site-service-actions">
                  <Link href={`/services/${service.slug}`} aria-label={`View service: ${service.name}`}>View service</Link>
                  <ServiceEnquiry service={service} />
                </div>
              </article>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
