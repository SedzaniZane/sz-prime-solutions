import ServicePage, { serviceMetadata } from "../service-page";

export const metadata = serviceMetadata("cleaning");

export default function Page() {
  return <ServicePage slug="cleaning" />;
}
