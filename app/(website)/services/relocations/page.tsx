import ServicePage, { serviceMetadata } from "../service-page";

export const metadata = serviceMetadata("relocations");

export default function Page() {
  return <ServicePage slug="relocations" />;
}
