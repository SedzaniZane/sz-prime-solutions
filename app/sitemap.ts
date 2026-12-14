import type { MetadataRoute } from "next";
import { siteOrigin } from "@/lib/site-url";
import { serviceGroups, services } from "./(website)/services/catalog";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["/", "/services", "/contact", "/about", "/careers", "/privacy"];
  const servicePages = services.map(({ slug }) => `/services/${slug}`);

  const groupPages = serviceGroups.map(({ slug }) => `/services/${slug}`);

  return [...pages, ...groupPages, ...servicePages].map((path) => ({
    url: new URL(path, siteOrigin).href,
  }));
}
