"use client";

import Link from "next/link";

export default function WebsiteError({ reset }: { reset: () => void }) {
  return (
    <section className="site-wrap site-page">
      <h1>This page couldn’t load</h1>
      <p>Try again or return to the homepage.</p>
      <div className="site-actions">
        <button type="button" className="site-button" onClick={reset}>Try again</button>
        <Link href="/">Go to homepage</Link>
      </div>
    </section>
  );
}
