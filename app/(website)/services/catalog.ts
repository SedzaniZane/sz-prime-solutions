export const homeAndMoving = { id: "home", slug: "home-and-moving", title: "Home & moving",
    summary: "Cleaning, moving and accommodation support for everyday transitions.", services: [
    { slug: "cleaning", name: "SZ Pristine Cleaning", detail: "Residential, move-in, move-out and commercial cleaning enquiries.",
      preparation: "Share the property type, the areas that need cleaning and your preferred date." },
    { slug: "relocations", name: "SZ Prime Relocations", detail: "Moving, transport coordination and help with move-in arrangements.",
      preparation: "Tell us the pickup and drop-off suburbs, what needs moving and your preferred date." },
    { slug: "accommodation", name: "SZ Prime Living Accommodations", detail: "Help finding accommodation and connecting with landlords.",
      preparation: "Share the area, move-in date, budget and type of accommodation you need." },
  ] } as const;

export const propertyAndFacilities = { id: "property", slug: "property-and-facilities", title: "Property & facilities",
    summary: "Property upkeep, facilities support and help finding a service provider.", services: [
    { slug: "facilities", name: "SZ Prime Facilities", detail: "Facilities and property support for businesses and property managers.",
      preparation: "Describe the site, the support needed and whether it is a once-off or recurring request." },
    { slug: "plug-connect", name: "SZ Prime Plug-Connect", detail: "Help connecting with providers for household and business needs.",
      preparation: "Tell us the type of provider you are looking for, your location and when you need help." },
  ] } as const;

export const businessAndTechnology = { id: "business", slug: "business-and-technology", title: "Business & technology",
    summary: "Websites, automation and practical support for small businesses.", services: [
    { slug: "tech-hub", name: "SZ Prime Tech Hub", detail: "Websites, applications, dashboards and automation.",
      preparation: "Share what you are building, who will use it and what you want it to do." },
    { slug: "business-support", name: "SZ Prime Business Solutions", detail: "Support with small business processes and systems.",
      preparation: "Tell us which part of your business you want to organise or improve." },
  ] } as const;

export const serviceGroups = [homeAndMoving, propertyAndFacilities, businessAndTechnology] as const;

export type ServiceGroup = (typeof serviceGroups)[number];
export type Service = ServiceGroup["services"][number];
export type ServiceSlug = Service["slug"];
export const services: readonly Service[] = serviceGroups.flatMap(
  (group): readonly Service[] => group.services,
);

export function getService(slug: ServiceSlug) {
  const service = services.find((item) => item.slug === slug);
  if (!service) throw new Error(`Unknown service: ${slug}`);
  return service;
}
