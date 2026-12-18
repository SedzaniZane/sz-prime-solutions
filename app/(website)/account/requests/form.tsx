"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { services } from "../../services/catalog";
import { submitQuoteRequest } from "./actions";

export default function QuoteRequestForm({ initial, requestKey }: { initial: string; requestKey: string }) {
  const [result, action, pending] = useActionState(submitQuoteRequest, null);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (result?.submitted && dialog.current && !dialog.current.open) dialog.current.showModal();
  }, [result?.submitted]);
  function continueToRequests() {
    if (!result?.submitted) return;
    dialog.current?.close();
    window.location.assign(`/account/requests?submitted=${encodeURIComponent(result.submitted)}`);
  }
  const [service, setService] = useState(initial);
  const [area, setArea] = useState("");
  const [details, setDetails] = useState("");

  return (
    <section className="site-card" id="request-quote" aria-labelledby="request-quote-heading">
      <h2 id="request-quote-heading">Request a quote</h2>
      <p>Tell us what you need. Our team will review availability and your requirements before preparing a quotation. This is not a confirmed booking or payment.</p>
      <form className="site-form" action={action}>
        <input type="hidden" name="requestKey" value={requestKey} />
        <label>Service
          <select name="service" required value={service} onChange={(event) => setService(event.target.value)}>
            <option value="">Choose a service</option>
            {services.map(({ slug, name }) => <option key={slug} value={slug}>{name}</option>)}
          </select>
        </label>
        <label>Suburb or town
          <input name="area" required maxLength={80} value={area} onChange={(event) => setArea(event.target.value)} />
        </label>
        <label>What do you need?
          <textarea name="details" required maxLength={1000} rows={4} value={details}
            onChange={(event) => setDetails(event.target.value)} />
        </label>
        <button className="site-button" type="submit" disabled={pending || !!result?.submitted}>{pending ? "Submitting…" : "Submit quote request"}</button>
        {result?.error && <p role="alert" className="site-form-error">{result.error}</p>}
      </form>
      {result?.submitted && (
        <dialog ref={dialog} className="site-request-dialog" aria-labelledby="request-success-heading" onCancel={(event) => { event.preventDefault(); continueToRequests(); }}>
          <h2 id="request-success-heading">Request received!</h2>
          <p>Thank you. Our team will review your enquiry and contact you about the next steps. You can track its progress in My requests.</p>
          <button type="button" className="site-button" onClick={continueToRequests}>View my requests</button>
        </dialog>
      )}
    </section>
  );
}
