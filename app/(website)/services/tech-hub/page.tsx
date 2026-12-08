import ServicePage, { serviceMetadata } from "../service-page";

export const metadata = serviceMetadata("tech-hub");

export default function Page() {
  return <ServicePage slug="tech-hub" />;
}
