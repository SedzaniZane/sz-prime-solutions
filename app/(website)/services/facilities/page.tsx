import ServicePage, { serviceMetadata } from "../service-page";

export const metadata = serviceMetadata("facilities");

export default function Page() {
  return <ServicePage slug="facilities" />;
}
