import { requestWorkflow } from "@/lib/request-workflow";
import RequestProgress from "../../request-progress";
import NoteSubmitButton from "./note-submit-button";
import CustomerLocationField from "../../customer-location-field";
import { billingMode, quotationStatus } from "@/lib/billing-settlement";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { validateCustomerContacts } from "@/lib/customer-validation";
import "../../ops.css";

const units = [
  ["prime_living", "SZ Prime Living Accommodations"],
  ["prime_relocations", "SZ Prime Relocations"],
  ["pristine_cleaning", "SZ Pristine Cleaning"],
  ["prime_plug_connect", "SZ Prime Plug-Connect"],
  ["prime_facilities", "SZ Prime Facilities"],
  ["prime_tech_hub", "SZ Prime Tech Hub"],
  ["prime_business_solutions", "SZ Prime Business Solutions"],
] as const;

const statuses = [
  ["new", "New"],
  ["qualified", "Qualified"],
  ["quoted", "Quoted"],
  ["awaiting_payment", "Awaiting payment"],
  ["paid", "Paid"],
  ["scheduled", "Scheduled"],
  ["in_progress", "In progress"],
  ["completed", "Completed"],
  ["cancelled", "Cancelled"],
] as const;

type Params = Promise<{ id: string }>;
type SearchParams = Promise<{ error?: string; saved?: string; quote_created?: string }>;

function fail(id: string, message: string): never {
  redirect(`/ops/requests/${id}?error=${encodeURIComponent(message)}`);
}

async function updateRequest(id: string, formData: FormData) {
  "use server";

  const supabase = await createClient();

  const fullName = String(formData.get("full_name") ?? "").trim();
  const phoneInput = String(formData.get("phone") ?? "");
  const emailInput = String(formData.get("email") ?? "");
  const unit = String(formData.get("unit") ?? "");
  const status = String(formData.get("status") ?? "");
  const serviceType = String(formData.get("service_type") ?? "").trim();
  const preferredDate = String(formData.get("preferred_date") ?? "").trim();

  if (!fullName) fail(id, "Customer name is required.");
  if (!serviceType) fail(id, "Service requested is required.");
  if (!units.some(([value]) => value === unit)) fail(id, "Select a valid business unit.");
  if (!statuses.some(([value]) => value === status)) fail(id, "Select a valid request status.");

  const contacts = validateCustomerContacts(phoneInput, emailInput);
  if (!contacts.ok) fail(id, contacts.message);

  let preferredDateIso: string | null = null;
  if (preferredDate) {
    const parsed = new Date(preferredDate);
    if (Number.isNaN(parsed.getTime())) fail(id, "Enter a valid service date and time.");
    preferredDateIso = parsed.toISOString();
  }

  const { error } = await supabase.rpc("update_customer_service_request", {
    p_request_id: id,
    p_full_name: fullName,
    p_phone: contacts.phone,
    p_email: contacts.email,
    p_preferred_language: String(formData.get("preferred_language") ?? "English"),
    p_location_text: String(formData.get("location_text") ?? "").trim() || null,
    p_unit: unit,
    p_status: status,
    p_service_type: serviceType,
    p_description: String(formData.get("description") ?? "").trim() || null,
    p_preferred_date: preferredDateIso,
  });

  if (error) fail(id, error.message);

  redirect(`/ops/requests/${id}?saved=1`);
}

async function addNote(id: string, customerId: string, formData: FormData) {
  "use server";

  const note = String(formData.get("note") ?? "").trim();
  if (!note) fail(id, "Enter a note before saving.");

  const supabase = await createClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) fail(id, "Your staff session has expired. Sign in and try again.");

  // The pending button blocks repeat clicks in the browser. This recent-match
  // guard also makes an immediate retry safe if navigation or the network repeats it.
  const duplicateSince = new Date(Date.now() - 60_000).toISOString();
  const { data: existing, error: lookupError } = await supabase
    .from("customer_notes")
    .select("id")
    .eq("customer_id", customerId)
    .eq("created_by", user.id)
    .eq("note", note)
    .gte("created_at", duplicateSince)
    .limit(1);

  if (lookupError) fail(id, lookupError.message);

  if (!existing?.length) {
    const { error } = await supabase.from("customer_notes").insert({
      customer_id: customerId,
      note,
      created_by: user.id,
    });
    if (error) fail(id, error.message);
  }

  redirect(`/ops/requests/${id}?saved=1`);
}

function toLocalInput(value: string | null) {
  if (!value) return "";
  const d = new Date(value);
  const offset = d.getTimezoneOffset();
  const local = new Date(d.getTime() - offset * 60_000);
  return local.toISOString().slice(0, 16);
}

function labelForUnit(value: string) {
  return units.find(([key]) => key === value)?.[1] ?? value;
}

function labelForStatus(value: string) {
  return statuses.find(([key]) => key === value)?.[1] ?? value;
}

export default async function RequestDetailPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const { id } = await params;
  const { error, saved, quote_created } = await searchParams;
  const supabase = await createClient();

  const { data: request, error: requestError } = await supabase
    .from("service_requests")
    .select(`
      id,
      customer_id,
      unit,
      service_type,
      description,
      status,
      preferred_date,
      source,
      created_at,
      updated_at,
      customers(
        id,
        full_name,
        phone,
        email,
        preferred_language,
        location_text,
        created_at
      )
    `)
    .eq("id", id)
    .single();

  if (requestError || !request) notFound();

  const customer = Array.isArray(request.customers) ? request.customers[0] : request.customers;
  if (!customer) notFound();

  const [{ data: notes }, { data: events }, { data: quotations }, { data: job }] = await Promise.all([
    supabase
      .from("customer_notes")
      .select("id, note, created_by, created_at")
      .eq("customer_id", customer.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("request_events")
      .select("id, event_type, from_status, to_status, detail, created_by, created_at")
      .eq("service_request_id", id)
      .order("created_at", { ascending: false }),
    supabase
      .from("quotations")
      .select("id, quotation_number, subtotal, fees, total, currency, status, approval_status, valid_until, created_at")
      .eq("service_request_id", id)
      .order("created_at", { ascending: false }),
    supabase
      .from("jobs")
      .select("id, status, scheduled_start, scheduled_end, fulfilment_type")
      .eq("service_request_id", id)
      .maybeSingle(),
  ]);

  const [{ data: quotePayments, error: paymentError }, { data: invoices, error: invoiceError }] = await Promise.all([
    supabase.from("payments").select("quotation_id, amount, currency, status, metadata").eq("service_request_id", id).eq("status", "paid"),
    supabase.from("invoices").select("id, quotation_id, mode").in("quotation_id", (quotations ?? []).map(quote => quote.id)),
  ]);
  if (paymentError || invoiceError) throw new Error("Unable to verify quotation settlement.");
  const quoteLabel = (quote: NonNullable<typeof quotations>[number]) => quotationStatus(quote,
    invoices?.find(invoice => invoice.quotation_id === quote.id)?.mode ?? billingMode(process.env.YOCO_SECRET_KEY),
    (quotePayments ?? []).filter(payment => payment.quotation_id === quote.id));

  const workflow = requestWorkflow({
    requestId: id,
    status: request.status,
    quotes: (quotations ?? []).map(quote => ({ id: quote.id, progress: quoteLabel(quote) })),
    jobId: job?.id,
    invoiceIdByQuote: Object.fromEntries((invoices ?? []).map(invoice => [invoice.quotation_id, invoice.id])),
  });

  const addNoteAction = addNote.bind(null, id, customer.id);
  const updateAction = updateRequest.bind(null, id);

  return (
    <main className="ops-form-page">
      <section className="request-detail-shell">
        <div className="form-topbar">
          <div>
            <p className="eyebrow">SERVICE REQUEST</p>
            <h1>{request.service_type}</h1>
            <p>
              {customer.full_name} · {labelForUnit(request.unit)} · {labelForStatus(request.status)}
            </p>
          </div>
          <Link href="/ops#requests" className="button-link secondary-action">Back to service requests</Link>
        </div>

        {error && <div className="form-error">{error}</div>}
        {saved && <div className="form-success">Request updated.</div>}
        {quote_created && <div className="form-success">Quotation created.</div>}

        <RequestProgress workflow={workflow} />

        <div className="detail-grid">
          <section className="detail-main">
            <form action={updateAction} className="request-form">
              <fieldset>
                <legend>Customer profile</legend>
                <div className="form-grid">
                  <label>
                    Customer full name *
                    <input name="full_name" defaultValue={customer.full_name ?? ""} required />
                  </label>

                  <label>
                    Customer mobile number
                    <input name="phone" type="tel" defaultValue={customer.phone ?? ""} />
                  </label>

                  <label>
                    Customer email address
                    <input name="email" type="email" defaultValue={customer.email ?? ""} />
                  </label>

                  <label>
                    Preferred language
                    <select name="preferred_language" defaultValue={customer.preferred_language ?? "English"}>
                      <option>English</option>
                      <option>Tshivenda</option>
                      <option>Sepedi</option>
                      <option>isiZulu</option>
                      <option>Setswana</option>
                      <option>Sesotho</option>
                      <option>isiXhosa</option>
                      <option>Afrikaans</option>
                    </select>
                  </label>

                  <CustomerLocationField initialLocation={customer.location_text ?? ""} />
                </div>
              </fieldset>

              <fieldset id="request-management">
                <legend>Request management</legend>
                <div className="form-grid">
                  <label>
                    Assigned business unit *
                    <select name="unit" defaultValue={request.unit} required>
                      {units.map(([value, label]) => (
                        <option value={value} key={value}>{label}</option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Request status *
                    <select name="status" defaultValue={request.status} required>
                      {statuses.map(([value, label]) => (
                        <option value={value} key={value}>{label}</option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Service requested *
                    <input name="service_type" defaultValue={request.service_type} required />
                  </label>

                  <label>
                    Preferred date and time
                    <input
                      name="preferred_date"
                      type="datetime-local"
                      defaultValue={toLocalInput(request.preferred_date)}
                    />
                  </label>

                  <label className="form-span-2">
                    What does the customer need?
                    <textarea name="description" rows={5} defaultValue={request.description ?? ""} />
                  </label>
                </div>
              </fieldset>

              <div className="form-actions">
                <button type="submit">Save changes</button>
              </div>
            </form>
          </section>

          <aside className="detail-side">
            <section className="detail-card">
              <p className="eyebrow">REQUEST DETAILS</p>
              <dl>
                <div><dt>Status</dt><dd>{labelForStatus(request.status)}</dd></div>
                <div><dt>Source</dt><dd>{request.source === "whatsapp" ? "WhatsApp" : request.source ?? "Unknown"}</dd></div>
                <div><dt>Created</dt><dd>{new Date(request.created_at).toLocaleString("en-ZA")}</dd></div>
                <div><dt>Updated</dt><dd>{new Date(request.updated_at).toLocaleString("en-ZA")}</dd></div>
              </dl>
            </section>



            <section className="detail-card">
              <div className="detail-card-heading">
                <div>
                  <h3>Quotations</h3>
                </div>
                <Link href={`/ops/requests/${id}/quotation/new`} className="mini-action">
                  Create quotation
                </Link>
              </div>

              <div className="timeline-list">
                {(quotations ?? []).length === 0 ? (
                  <p className="empty-copy">No quotations yet.</p>
                ) : (
                  (quotations ?? []).map((quote) => (
                    <article key={quote.id} className="quote-item">
                      <div className="quote-row">
                        <Link href={`/ops/quotations/${quote.id}`} className="table-link">
                          <strong>
                            {new Intl.NumberFormat("en-ZA", {
                              style: "currency",
                              currency: quote.currency ?? "ZAR",
                            }).format(Number(quote.total ?? 0))}
                          </strong>
                        </Link>
                        <span className="status">{quoteLabel(quote)}</span>
                      </div>
                      <p>
                        <Link href={`/ops/quotations/${quote.id}`} className="table-link">
                          {quote.quotation_number ?? "View quotation"}
                        </Link>
                        {" · "}
                        Approval: {String(quote.approval_status ?? "not_requested").replaceAll("_", " ")}
                      </p>
                      <p>
                        Subtotal R{Number(quote.subtotal ?? 0).toFixed(2)} · Fees R{Number(quote.fees ?? 0).toFixed(2)}
                      </p>
                      <small>
                        Created {new Date(quote.created_at).toLocaleString("en-ZA")}
                        {quote.valid_until ? ` · Valid until ${quote.valid_until}` : ""}
                      </small>
                    </article>
                  ))
                )}
              </div>
            </section>

            <section className="detail-card">
              <div className="detail-card-heading">
                <div>
                  <h3>Job scheduling</h3>
                </div>
                {job ? (
                  <Link href={`/ops/jobs/${job.id}`} className="mini-action">Manage job</Link>
                ) : request.status === "paid" ? (
                  <Link href={`/ops/requests/${id}/schedule`} className="mini-action">Schedule job</Link>
                ) : null}
              </div>

              {job ? (
                <div className="timeline-list">
                  <article>
                    <strong>{String(job.status).replaceAll("_", " ")}</strong>
                    <p>{new Date(job.scheduled_start).toLocaleString("en-ZA")}</p>
                    <small>
                      {job.fulfilment_type === "partner" ? "Plug-Connect partner" : "Internal SZ Prime team"}
                    </small>
                  </article>
                </div>
              ) : (
                <p className="empty-copy">
                  {request.status === "paid"
                    ? "Payment is confirmed. This request is ready to schedule."
                    : "Schedule the job once payment is confirmed."}
                </p>
              )}
            </section>

            <section className="detail-card" id="customer-follow-up">
              <p className="eyebrow">CUSTOMER NOTES &amp; FOLLOW-UP</p>
              <form action={addNoteAction} className="note-form">
                <textarea name="note" rows={4} placeholder="What did you agree with the customer?" />
                <NoteSubmitButton />
              </form>

              <div className="timeline-list">
                {(notes ?? []).length === 0 ? (
                  <p className="empty-copy">No internal notes yet.</p>
                ) : (
                  (notes ?? []).map((note) => (
                    <article key={note.id}>
                      <p>{note.note}</p>
                      <small>{new Date(note.created_at).toLocaleString("en-ZA")}</small>
                    </article>
                  ))
                )}
              </div>
            </section>

            <section className="detail-card">
              <p className="eyebrow">REQUEST HISTORY</p>
              <div className="timeline-list">
                {(events ?? []).length === 0 ? (
                  <p className="empty-copy">No request history yet.</p>
                ) : (
                  (events ?? []).map((event) => (
                    <article key={event.id}>
                      <strong>{event.event_type.replaceAll("_", " ")}</strong>
                      <p>
                        {event.from_status ? `${labelForStatus(event.from_status)} → ` : ""}
                        {event.to_status ? labelForStatus(event.to_status) : ""}
                      </p>
                      <small>{new Date(event.created_at).toLocaleString("en-ZA")}</small>
                    </article>
                  ))
                )}
              </div>
            </section>
          </aside>
        </div>
      </section>
    </main>
  );
}
