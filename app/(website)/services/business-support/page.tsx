import ServicePage, { serviceMetadata } from "../service-page";

export const metadata = serviceMetadata("business-support");

export default function Page() {
  return <ServicePage slug="business-support" />;
}
