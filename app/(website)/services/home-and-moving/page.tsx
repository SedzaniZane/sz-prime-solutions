import { homeAndMoving as group } from "../catalog";
import ServiceGroupPage, { groupMetadata } from "../service-group-page";

export const metadata = groupMetadata(group);

export default function HomeAndMoving() {
  return <ServiceGroupPage group={group} />;
}
