import Breadcrumbs from "../breadcrumbs";
import { GroupCards } from "./group-cards";

export const metadata = { title: "Services | SZ Prime Solutions", alternates: { canonical: "/services" } };

export default function Services() {
  return (
    <div className="site-wrap site-page">
      <Breadcrumbs current="Services" />
      <h1>Services</h1>
      <p className="site-lead">Choose the area you need help with. We’ll confirm availability and coverage when you enquire.</p>
      <section className="site-section" aria-labelledby="service-areas">
        <h2 id="service-areas">Explore our service areas</h2>
        <GroupCards />
      </section>
    </div>
  );
}
