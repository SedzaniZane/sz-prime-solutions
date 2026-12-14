import Link from "next/link";
import Breadcrumbs from "../breadcrumbs";
import { GroupArtwork } from "./group-cards";
import { getService, serviceGroups, type ServiceSlug } from "./catalog";
import { ServiceEnquiry } from "./enquiry";

export function serviceMetadata(slug: ServiceSlug) {
  const { name, detail } = getService(slug);
  return {
    title: `${name} | SZ Prime Solutions`,
    description: detail,
    alternates: { canonical: `/services/${slug}` },
  };
}

export default function ServicePage({ slug }: { slug: ServiceSlug }) {
  const service = getService(slug);
  const group = serviceGroups.find(({ services }) => services.some((item) => item.slug === slug));

  return (
    <article className="site-wrap site-page site-service-detail">
      <Breadcrumbs items={[
        { href: "/services", label: "Services" },
        ...(group ? [{ href: `/services/${group.slug}`, label: group.title }] : []),
      ]} current={service.name} />
      <div className="site-section-intro">
        <div>
          <h1>{service.name}</h1>
          <p className="site-lead">{service.detail}</p>
        </div>
        {group && <GroupArtwork id={group.id} />}
      </div>
      <div className="site-card">
        <h2>What to include in your enquiry</h2>
        <p>{service.preparation} We’ll confirm availability and coverage for your location.</p>
        <div className="site-actions">
          <Link href={`/contact?service=${service.slug}`} className="site-button">Prepare an enquiry</Link>
          <ServiceEnquiry service={service} />
        </div>
      </div>
    </article>
  );
}
