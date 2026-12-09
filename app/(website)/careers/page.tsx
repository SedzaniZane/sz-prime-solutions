import { billingContact } from "@/lib/billing-contact";

export const metadata = { title: "Careers | SZ Prime Solutions", alternates: { canonical: "/careers" } };

export default function Careers() {
  const { email } = billingContact();
  return (
    <article className="site-wrap site-page site-prose">
      <h1>Careers</h1>
      <p>No vacancies are listed here at the moment.</p>
      <a href={`mailto:${email}?subject=Careers%20enquiry`}>Contact us about careers</a>
    </article>
  );
}
