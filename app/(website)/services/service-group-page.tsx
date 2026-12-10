import Link from "next/link";
import Breadcrumbs from "../breadcrumbs";
import { type ServiceGroup } from "./catalog";
import { ServiceEnquiry } from "./enquiry";
import { GroupArtwork } from "./group-cards";

const ancestors = [{ href: "/services", label: "Services" }];

export function groupMetadata(group: ServiceGroup) {
  return {
    title: `${group.title} | SZ Prime Solutions`,
    description: group.summary,
    alternates: { canonical: `/services/${group.slug}` },
  };
}

export default function ServiceGroupPage({ group }: { group: ServiceGroup }) {
  return (
    <div className="site-wrap site-page">
      <Breadcrumbs items={ancestors} current={group.title} />
      <div className="site-section-intro">
        <div>
          <h1>{group.title}</h1>
          <p className="site-lead">{group.summary}</p>
        </div>
        <GroupArtwork id={group.id} />
      </div>
      <section className="site-section" aria-labelledby="group-services">
        <h2 id="group-services">Services in this area</h2>
        <div className="site-grid">
          {group.services.map((service) => (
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
    </div>
  );
}
