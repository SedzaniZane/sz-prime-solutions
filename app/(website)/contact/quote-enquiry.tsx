"use client";

import PrivacyNoticeLink from "../privacy-notice-link";

import { useState } from "react";
import { googleMapsCoordinates, googleMapsPin } from "@/lib/google-maps";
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
  const [pin, setPin] = useState("");
  const [locating, setLocating] = useState(false);
  const [locationStatus, setLocationStatus] = useState("");
  const mapsPin = googleMapsPin(pin);
  const invalidPin = Boolean(pin.trim() && !mapsPin);

  function useCurrentLocation() {
    if (!navigator.geolocation) {
      setLocationStatus("Location is unavailable. Paste a Google Maps link or enter your suburb.");
      return;
    }

    setLocating(true);
    setLocationStatus("Finding your location…");
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      setPin(googleMapsCoordinates(coords.latitude, coords.longitude));
      setLocationStatus(`Location added (within about ${Math.ceil(coords.accuracy)} m). Open the pin to check it.`);
      setLocating(false);
    }, () => {
      setLocationStatus("Couldn’t get your location. Paste a Google Maps link or enter your suburb.");
      setLocating(false);
    }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 });
  }

  const service = options.find(({ slug }) => slug === selection)?.name;
  const message = [
    service ? `Hello, I’d like a quote for ${service}.` : "Hello, I’d like to enquire about a service.",
    suburb.trim() && `Area: ${suburb.trim()}`,
    mapsPin && `Map pin: ${mapsPin}`,
    details.trim() && `Details: ${details.trim()}`,
  ].filter(Boolean).join("\n\n");
  const body = encodeURIComponent(message);
  const emailHref = `mailto:${email}?subject=${encodeURIComponent(service ? `Quote enquiry: ${service}` : "Service enquiry")}&body=${body}`;

  return (
    <section className="site-card site-enquiry-card" aria-labelledby="prepare-enquiry" aria-describedby="enquiry-help">
      <h2 id="prepare-enquiry">Prepare your enquiry</h2>
      <p id="enquiry-help">Tell us what you need. Review your message in WhatsApp or email before sending. <PrivacyNoticeLink>How we use your information</PrivacyNoticeLink></p>
      <div className="site-form site-enquiry-fields">
        <div className="site-enquiry-field">
          <label htmlFor="enquiry-service">Service</label>
          <select id="enquiry-service" value={selection} onChange={(event) => setSelection(event.target.value)}>
            <option value="">Help me choose</option>
            {options.map(({ slug, name }) => <option key={slug} value={slug}>{name}</option>)}
          </select>
        </div>
        <label htmlFor="enquiry-area">Suburb or town (optional)
          <input id="enquiry-area" value={suburb} maxLength={80} autoComplete="off" placeholder="Arcadia, Pretoria"
            onChange={(event) => setSuburb(event.target.value)} />
        </label>
        <div className="site-enquiry-field">
          <label htmlFor="enquiry-pin">Google Maps pin (optional)</label>
          <input id="enquiry-pin" type="url" autoComplete="off" maxLength={500} value={pin}
            disabled={locating} aria-invalid={invalidPin || undefined} aria-describedby="enquiry-pin-help"
            placeholder="Paste a Google Maps share link" onChange={(event) => {
              setPin(event.target.value);
              setLocationStatus("");
            }} />
          <p id="enquiry-pin-help">Add a pin for the place where you need the service.</p>
          <div className="site-location-actions">
            <button type="button" onClick={useCurrentLocation} disabled={locating}>Use my current location</button>
            {mapsPin && <a href={mapsPin} target="_blank" rel="noreferrer">Check pin in Google Maps</a>}
          </div>
          <span role="status">{invalidPin ? "Use a Google Maps share link. This pin won’t be included in your draft." : locationStatus}</span>
        </div>
        <label htmlFor="enquiry-details">What do you need? (optional)
          <textarea id="enquiry-details" value={details} maxLength={300} rows={4} placeholder="A deep clean for a two-bedroom flat."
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
