"use client";

import { useActionState, useState } from "react";
import PrivacyNoticeLink from "../../privacy-notice-link";
import { services } from "../../services/catalog";
import { submitQuoteRequest } from "./actions";

export default function QuoteRequestForm({ initial, requestKey }: { initial: string; requestKey: string }) {
  const [error, action, pending] = useActionState(submitQuoteRequest, "");
  const [service, setService] = useState(initial);
  const [area, setArea] = useState("");
  const [details, setDetails] = useState("");

  return (
    <section className="site-card" id="request-quote" aria-labelledby="request-quote-heading">
      <h2 id="request-quote-heading">Request a quote</h2>
      <p>Your request goes to our team and appears in My requests. <PrivacyNoticeLink>How we use your information</PrivacyNoticeLink></p>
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
        <button className="site-button" type="submit" disabled={pending}>{pending ? "Submitting…" : "Submit quote request"}</button>
        {error && <p role="alert" className="site-form-error">{error}</p>}
      </form>
    </section>
  );
}
