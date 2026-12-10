import { propertyAndFacilities as group } from "../catalog";
import ServiceGroupPage, { groupMetadata } from "../service-group-page";

export const metadata = groupMetadata(group);

export default function PropertyAndFacilities() {
  return <ServiceGroupPage group={group} />;
}
