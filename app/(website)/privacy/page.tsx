import Breadcrumbs from "../breadcrumbs";

export const metadata = { title: "Privacy & cookies | SZ Prime Solutions", alternates: { canonical: "/privacy" } };

const privacyEmail = "mailto:szprimesolutions@gmail.com?subject=Privacy%20enquiry";

export default function Privacy() {
  return (
    <article className="site-wrap site-page site-prose site-privacy">
      <Breadcrumbs current="Privacy & cookies" />
      <h1>Privacy & cookies</h1>
      <p>This notice explains how SZ Prime Solutions (Pty) Ltd uses personal information when you visit our website, contact us or use a client account.</p>

      <h2>Enquiries and services</h2>
      <p>When you contact us, we receive the contact details and service information you share, which may include a location, map pin and your correspondence. The enquiry form prepares a draft in your browser. If you open WhatsApp or your email app, the details in the draft pass to that service so you can review and send the message. Sharing your location is optional. You can provide a suburb or town instead.</p>
      <p>We use the information you share to respond, check coverage and availability, prepare quotes, arrange services and handle billing or support. When you ask us to arrange a service, we may share the details a provider needs to assess or carry out that request. We use necessary records to manage the service, resolve disputes and meet applicable recordkeeping obligations.</p>

      <h2>Accounts, payments and cookies</h2>
      <p>Where account access is available, we use your contact and account information to verify access, send account emails and show your account records. Supabase provides authentication and may set session cookies to keep you signed in. You can remove these in your browser settings, which can sign you out.</p>
      <p>The website uses Netlify for hosting. When you follow an external link to WhatsApp, Google Maps, social media or a payment provider such as Yoco, that service handles your visit under its own privacy terms. Some technology providers may process information outside South Africa.</p>

      <h2>How long we keep information</h2>
      <p>We keep information only for as long as we need it. We may keep records from a completed service for up to five years after the service closes where we still need them for support or to resolve a dispute. We remove or de-identify unnecessary information sooner. Accounting and tax records follow their applicable legal periods and records may be kept longer where a legal obligation or an open dispute requires it.</p>

      <h2>Inactive client accounts</h2>
      <p>We plan to email clients after three years without signing in, before reviewing their account for closure. The reminder will explain how to keep the account. Closing an account ends portal access. We may still need to retain invoices and other records for legal, accounting or dispute purposes.</p>

      <h2>Your privacy rights</h2>
      <p>You can ask for access, a correction or deletion, object where applicable, or withdraw consent where we rely on it.</p>
      <p>Contact our Information Officer, Sedzani Ndouvhada, at <a href={privacyEmail}>szprimesolutions@gmail.com</a>. The company’s address for formal notices is 1164 Zone 14, Letlhabile, Brits, North West, 0264.</p>
      <p>You can also submit a privacy complaint to the <a href="https://inforegulator.org.za/contact-us/">Information Regulator of South Africa</a>.</p>
    </article>
  );
}
