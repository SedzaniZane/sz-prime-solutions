"use client";

import { useState } from "react";
import { whatsappIcon } from "@/lib/contact-icons";

type Option = { slug: string; name: string };

export default function QuoteEnquiry({ options, initial, email, whatsappUrl }: {
  options: Option[];
  initial: string;
  email: string;
  whatsappUrl: string | null;
}) {
  const [selection, setSelection] = useState(initial);
  const [suburb, setSuburb] = useState("");
  const [details, setDetails] = useState("");
  const service = options.find(({ slug }) => slug === selection)?.name;
  const message = [
    service ? `Hello, I’d like a quote for ${service}.` : "Hello, I’d like to enquire about a service.",
    suburb.trim() && `Area: ${suburb.trim()}`,
    details.trim() && `Details: ${details.trim()}`,
  ].filter(Boolean).join("\n\n");
  const body = encodeURIComponent(message);
  const emailHref = `mailto:${email}?subject=${encodeURIComponent(service ? `Quote enquiry: ${service}` : "Service enquiry")}&body=${body}`;

  return (
    <section className="site-card site-enquiry-card" aria-labelledby="prepare-enquiry" aria-describedby="enquiry-help">
      <h2 id="prepare-enquiry">Prepare your enquiry</h2>
      <p id="enquiry-help">Add any details that help explain what you need. Then open your draft in WhatsApp or email to review and send it.</p>
      <div className="site-form site-enquiry-fields">
        <div className="site-enquiry-field">
          <label htmlFor="enquiry-service">Service</label>
          <select id="enquiry-service" value={selection} onChange={(event) => setSelection(event.target.value)}>
            <option value="">Help me choose</option>
            {options.map(({ slug, name }) => <option key={slug} value={slug}>{name}</option>)}
          </select>
        </div>
        <label htmlFor="enquiry-area">Suburb or town (optional)
          <input id="enquiry-area" value={suburb} maxLength={80} autoComplete="off"
            onChange={(event) => setSuburb(event.target.value)} />
        </label>
        <label htmlFor="enquiry-details">What do you need? (optional)
          <textarea id="enquiry-details" value={details} maxLength={300} rows={4}
            onChange={(event) => setDetails(event.target.value)} />
        </label>
      </div>
      <div className="site-actions">
        {whatsappUrl && (
          <a className="site-button" href={`${whatsappUrl}?text=${body}`}>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
              <path d={whatsappIcon} />
            </svg>
            Open WhatsApp
          </a>
        )}
        <a className={whatsappUrl ? undefined : "site-button"} href={emailHref}>Open email draft</a>
      </div>
    </section>
  );
}
