import { billingContact } from "@/lib/billing-contact";
import type { Service } from "./catalog";

export function ServiceEnquiry({ service, className }: { service: Service; className?: string }) {
  const { email, whatsappUrl } = billingContact();
  const href = whatsappUrl
    ? `${whatsappUrl}?text=${encodeURIComponent(`Hello, I’d like to enquire about ${service.name}.`)}`
    : `mailto:${email}?subject=${encodeURIComponent(service.name + " enquiry")}`;

  const label = whatsappUrl ? "Enquire on WhatsApp" : "Enquire by email";
  return <a className={className} href={href} aria-label={`${label}: ${service.name}`}>
    {label}
  </a>;
}
