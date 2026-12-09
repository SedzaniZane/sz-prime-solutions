export const serviceGroups = [
  { id: "home", title: "Home & moving", services: [
    { slug: "cleaning", name: "SZ Pristine Cleaning", detail: "Residential, move-in, move-out and commercial cleaning enquiries.",
      preparation: "Share the property type, the areas that need cleaning and your preferred date." },
    { slug: "relocations", name: "SZ Prime Relocations", detail: "Moving, transport coordination and help with move-in arrangements.",
      preparation: "Tell us the pickup and drop-off suburbs, what needs moving and your preferred date." },
    { slug: "accommodation", name: "SZ Prime Living Accommodations", detail: "Help finding accommodation and connecting with landlords.",
      preparation: "Share the area, move-in date, budget and type of accommodation you need." },
  ] },
  { id: "property", title: "Property & facilities", services: [
    { slug: "facilities", name: "SZ Prime Facilities", detail: "Facilities and property support for businesses and property managers.",
      preparation: "Describe the site, the support needed and whether it is a once-off or recurring request." },
    { slug: "plug-connect", name: "SZ Prime Plug-Connect", detail: "Help connecting with providers for household and business needs.",
      preparation: "Tell us the type of provider you are looking for, your location and when you need help." },
  ] },
  { id: "business", title: "Business & technology", services: [
    { slug: "tech-hub", name: "SZ Prime Tech Hub", detail: "Websites, applications, dashboards and automation.",
      preparation: "Share what you are building, who will use it and what you want it to do." },
    { slug: "business-support", name: "SZ Prime Business Solutions", detail: "Support with small business processes and systems.",
      preparation: "Tell us which part of your business you want to organise or improve." },
  ] },
] as const;

export type Service = (typeof serviceGroups)[number]["services"][number];
export type ServiceSlug = Service["slug"];
export const services: readonly Service[] = serviceGroups.flatMap(
  (group): readonly Service[] => group.services,
);

export function getService(slug: ServiceSlug) {
  const service = services.find((item) => item.slug === slug);
  if (!service) throw new Error(`Unknown service: ${slug}`);
  return service;
}
