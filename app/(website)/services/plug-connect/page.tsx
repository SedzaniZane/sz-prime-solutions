import ServicePage, { serviceMetadata } from "../service-page";

export const metadata = serviceMetadata("plug-connect");

export default function Page() {
  return <ServicePage slug="plug-connect" />;
}
