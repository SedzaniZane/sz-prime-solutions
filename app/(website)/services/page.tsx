import { billingContact } from "@/lib/billing-contact";

export const metadata = { title: "Services | SZ Prime Solutions" };

const groups = [
  { id: "home", title: "Home & moving", services: [
    ["SZ Pristine Cleaning", "Residential, move-in, move-out and commercial cleaning enquiries."],
    ["SZ Prime Relocations", "Moving, transport coordination and help with move-in arrangements."],
    ["SZ Prime Living Accommodations", "Help finding accommodation and connecting with landlords."],
  ] },
  { id: "property", title: "Property & facilities", services: [
    ["SZ Prime Facilities", "Facilities and property support for businesses and property managers."],
    ["SZ Prime Plug-Connect", "Help connecting with providers for household and business needs."],
  ] },
  { id: "business", title: "Business & technology", services: [
    ["SZ Prime Tech Hub", "Websites, applications, dashboards and automation."],
    ["SZ Prime Business Solutions", "Support with small business processes and systems."],
  ] },
];

export default function Services() {
  const contact = billingContact();
  return (
    <div className="site-wrap site-page">
      <h1>Services</h1>
      <p className="site-lead">Ask us about the service you need. We’ll confirm availability and coverage for your location.</p>
      {groups.map(({ id, title, services }) => (
        <section key={id} id={id} className="site-section">
          <h2>{title}</h2>
          <div className="site-grid">
            {services.map(([name, detail]) => (
              <article className="site-card" key={name}>
                <h3>{name}</h3>
                <p>{detail}</p>
                <a aria-label={`Enquire about ${name}`} href={contact.whatsappUrl
                  ? `${contact.whatsappUrl}?text=${encodeURIComponent(`Hello, I’d like to enquire about ${name}.`)}`
                  : `mailto:${contact.email}?subject=${encodeURIComponent(name + " enquiry")}`}>Enquire</a>
              </article>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
