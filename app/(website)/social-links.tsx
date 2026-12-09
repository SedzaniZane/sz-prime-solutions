import { whatsappIcon } from "@/lib/contact-icons";

export const businessWhatsAppUrl = "https://wa.me/message/JR72KD7UBL3AO1";

const socialLinks = [
  {
    label: "Instagram",
    href: "https://www.instagram.com/sz_primesolutions/",
    icon: "M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4Z M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z M17.5 6.5h.01",
  },
  {
    label: "TikTok",
    href: "https://www.tiktok.com/@szprimesolutions",
    icon: "M14 3h3c0 2.8 2.2 5 5 5v3a8 8 0 0 1-5-1.8v6.3a5.5 5.5 0 1 1-5.5-5.5v3a2.5 2.5 0 1 0 2.5 2.5V3Z",
  },
  {
    label: "Facebook",
    href: "https://www.facebook.com/share/1KosCSaYZA/?mibextid=wwXIfr",
    icon: "M14 21v-8h3l.5-3H14V8c0-.9.4-1.5 1.6-1.5H18V3.3c-.5-.1-1.5-.3-2.8-.3C12.4 3 11 4.8 11 7.8V10H8v3h3v8h3Z",
  },
  { label: "WhatsApp", href: businessWhatsAppUrl, icon: whatsappIcon },
];

export default function SocialLinks() {
  return (
    <nav aria-labelledby="site-social-heading" className="site-social-links">
      <h2 id="site-social-heading">Connect with us on Socials</h2>
      <ul>
        {socialLinks.map(({ label, href, icon }) => (
          <li key={label}>
            <a href={href}>
              <svg aria-hidden="true" focusable="false" width="20" height="20" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                <path d={icon} />
              </svg>
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
