import Link from "next/link";
import { redirect } from "next/navigation";
import { billingContact } from "@/lib/billing-contact";
import { createClient } from "@/utils/supabase/server";
import { clientAccountsEnabled } from "../settings";

type Invoice = {
  invoice_number: string;
  issued_at: string;
  service_type: string;
  currency: string;
  total: number;
};

const pageSize = 25;
const date = new Intl.DateTimeFormat("en-ZA", { dateStyle: "medium", timeZone: "Africa/Johannesburg" });

export default async function Invoices({ searchParams }: {
  searchParams: Promise<{ page?: string }>;
}) {
  if (!clientAccountsEnabled()) redirect("/account");
  const client = await createClient();
  const { data: { user } } = await client.auth.getUser();
  if (!user) redirect("/account");

  const { page: requestedPage } = await searchParams;
  const number = Number(requestedPage);
  const page = Number.isSafeInteger(number) && number > 0 && number <= 80_000_000 ? number : 1;
  const { data, error } = await client.rpc("list_client_invoices", { p_offset: (page - 1) * pageSize });
  const invoices = (data ?? []) as Invoice[];
  const { email } = billingContact();

  return (
    <>
      <Link href="/account">Back to your account</Link>
      <h1>Invoices</h1>
      {error ? <p role="alert">We couldn’t load your invoices. Try again shortly or contact support.</p> : (
        invoices.length ? (
          <>
            <ul className="client-invoices">
              {invoices.slice(0, pageSize).map((invoice) => (
                <li className="site-card" key={invoice.invoice_number}>
                  <div>
                    <h2>{invoice.invoice_number}</h2>
                    <p>{date.format(new Date(invoice.issued_at))} · {invoice.service_type}</p>
                  </div>
                  <div>
                    <p><strong>{new Intl.NumberFormat("en-ZA", { style: "currency", currency: invoice.currency }).format(invoice.total)}</strong></p>
                    <a href={`mailto:${email}?subject=${encodeURIComponent(`Copy of invoice ${invoice.invoice_number}`)}`}>Request a copy</a>
                  </div>
                </li>
              ))}
            </ul>
            <p>Total shown is the amount originally invoiced. Contact support for payment or balance queries.</p>
          </>
        ) : <p>There are no invoices to show here. If you’re expecting an invoice, contact us with your reference.</p>
      )}
      {!error && (page > 1 || invoices.length > pageSize) && (
        <nav className="client-account-links" aria-label="Invoice pages">
          {page > 1 && <Link href={`/account/invoices?page=${page - 1}`}>Newer invoices</Link>}
          {invoices.length > pageSize && <Link href={`/account/invoices?page=${page + 1}`}>Older invoices</Link>}
        </nav>
      )}
      <p><Link href="/contact">Get invoice support</Link></p>
    </>
  );
}
