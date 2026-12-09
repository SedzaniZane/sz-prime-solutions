import ServicePage, { serviceMetadata } from "../service-page";

export const metadata = serviceMetadata("accommodation");

export default function Page() {
  return <ServicePage slug="accommodation" />;
}
