"use client";

import Link from "next/link";
import { useState, useRef } from "react";
import { services } from "./services/catalog";

const topics = [
  { label: "Cleaning", slug: "cleaning" },
  { label: "Moving", slug: "relocations" },
  { label: "Accommodation", slug: "accommodation" },
  { label: "Facilities", slug: "facilities" },
  { label: "Find a provider", slug: "plug-connect" },
  { label: "Technology", slug: "tech-hub" },
  { label: "Business support", slug: "business-support" },
] as const;

export default function ServiceAssistant() {
  const [open, setOpen] = useState(false);
  const [selection, setSelection] = useState<string>("");
  const launcher = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const service = services.find((item) => item.slug === selection);
  function close() {
    setOpen(false);
    launcher.current?.focus();
  }
  return (
    <aside className="sz-assistant" aria-label="SZ Prime service assistant"
      onKeyDown={(event) => { if (event.key === "Escape" && open) close(); }}>
      {open && (
        <section className="sz-assistant-panel" id="sz-assistant-panel" aria-labelledby="sz-assistant-heading">
          <div className="sz-assistant-header">
            <h2 id="sz-assistant-heading" tabIndex={-1} ref={heading}>SZ Prime Assistant</h2>
            <button type="button" onClick={close} aria-label="Close assistant">Close</button>
          </div>
          <p>Welcome! I’m a guided service assistant. How can we help you today?</p>
          <div className="sz-assistant-topics" aria-label="Choose a topic">
            {topics.map((topic) => <button key={topic.slug} type="button" aria-pressed={selection === topic.slug} onClick={() => setSelection(topic.slug)}>{topic.label}</button>)}
            <button type="button" aria-pressed={selection === "account"} onClick={() => setSelection("account")}>My requests</button>
            <button type="button" aria-pressed={selection === "human"} onClick={() => setSelection("human")}>Speak to our team</button>
          </div>
          <div className="sz-assistant-answer" aria-live="polite">
            {service ? <><strong>{service.name}</strong><p>{service.detail}</p><p>{service.preparation}</p><Link href={`/contact?service=${service.slug}`} onClick={close}>Request a quote</Link></> :
              selection === "account" ? <><p>Sign in to see your own requests and available invoice summaries.</p><Link href="/account" onClick={close}>Open my account</Link></> :
              selection === "human" ? <><p>Our team can confirm prices, availability and next steps.</p><Link href="/contact?channel=message" onClick={close}>Contact our team</Link></> :
              <p>Choose a topic to get started.</p>}
          </div>
          <small>No messages are sent or stored by this assistant. Please do not share passwords or payment details. <Link href="/privacy" onClick={close}>Privacy policy</Link></small>
        </section>
      )}
      <button ref={launcher} type="button" className="sz-assistant-launcher" aria-expanded={open} aria-controls={open ? "sz-assistant-panel" : undefined} onClick={() => { if (open) close(); else { setOpen(true); requestAnimationFrame(() => heading.current?.focus()); } }}>{open ? "Close help" : "Chat with us"}</button>
    </aside>
  );
}
