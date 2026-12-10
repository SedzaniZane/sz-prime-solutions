import { randomUUID } from "node:crypto";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { services } from "../../services/catalog";
import { getVerifiedClient } from "../client-user";
import QuoteRequestForm from "./form";

type QuoteRequest = { id: string; service: string; status: string; created_at: string };

export default async function Requests({ searchParams }: {
  searchParams: Promise<{ service?: string; submitted?: string; page?: string }>;
}) {
  if (!(await getVerifiedClient())) redirect("/account");

  const { service, submitted, page } = await searchParams;
  const pageSize = 25;
  const pageNumber = page && /^\d{1,5}$/.test(page) ? Math.max(1, Number(page)) : 1;
  const client = await createClient();
  const { data, error } = await client.rpc("list_client_quote_requests", { p_offset: (pageNumber - 1) * pageSize });
  const requests = (data ?? []) as QuoteRequest[];
  const initial = services.find(({ slug }) => slug === service)?.slug ?? "";
  const requestKey = randomUUID();

  return (
    <>
      <Link href="/account">Back to my account</Link>
      <h1>My requests</h1>
      {requests.some(({ id }) => id === submitted) && <p role="status">Your quote request was submitted.</p>}
      {error ? <p role="alert">We couldn’t load your requests. Try again shortly.</p> : (
        requests.length > 0 ? (
          <ul className="client-invoices">
            {requests.slice(0, pageSize).map((request) => (
              <li className="site-card" key={request.id}>
                <strong>{request.service}</strong>
                <p>{request.status.replaceAll("_", " ")} · {new Intl.DateTimeFormat("en-ZA", {
                  dateStyle: "medium", timeZone: "Africa/Johannesburg",
                }).format(new Date(request.created_at))}</p>
                <p>Reference <code>{request.id}</code></p>
              </li>
            ))}
          </ul>
        ) : <p>{pageNumber === 1 ? "You haven’t submitted a quote request yet." : "There are no requests on this page."}</p>
      )}
      <div className="site-actions">
        {pageNumber > 1 && <Link href={`/account/requests?page=${pageNumber - 1}`}>Previous requests</Link>}
        {requests.length > pageSize && <Link href={`/account/requests?page=${pageNumber + 1}`}>More requests</Link>}
      </div>
      <QuoteRequestForm key={requestKey} initial={initial} requestKey={requestKey} />
    </>
  );
}
