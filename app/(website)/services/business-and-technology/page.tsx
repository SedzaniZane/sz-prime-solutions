import { businessAndTechnology as group } from "../catalog";
import ServiceGroupPage, { groupMetadata } from "../service-group-page";

export const metadata = groupMetadata(group);

export default function BusinessAndTechnology() {
  return <ServiceGroupPage group={group} />;
}
