import { billingContact } from "@/lib/billing-contact";
import type { Service } from "./catalog";

export function ServiceEnquiry({ service, className }: { service: Service; className?: string }) {
  const { email, whatsappUrl } = billingContact();
  const href = whatsappUrl
    ? `${whatsappUrl}?text=${encodeURIComponent(`Hello, I’d like to enquire about ${service.name}.`)}`
    : `mailto:${email}?subject=${encodeURIComponent(service.name + " enquiry")}`;

  return <a className={className} href={href} aria-label={`Enquire about ${service.name}`}>
    {whatsappUrl ? "Enquire on WhatsApp" : "Enquire by email"}
  </a>;
}
