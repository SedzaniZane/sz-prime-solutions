"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { staffSignIn } from "./actions";
import "./login.css";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [message, signIn, loading] = useActionState(staffSignIn, "");

  return (
    <main className="login-shell">
      <section className="login-card">
        <p className="login-eyebrow">SZ PRIME SOLUTIONS</p>
        <h1>Operations sign in</h1>
        <p className="login-copy">
          We love you, but staff only on this side. Sign in to manage service requests, quotations and operations.
        </p>

        <form action={signIn}>
          <label>
            Email
            <input
              type="email"
              name="email"
              maxLength={254}
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
            />
          </label>

          <label>
            Password
            <input
              type="password"
              name="password"
              maxLength={256}
              required
              autoComplete="current-password"
            />
          </label>

          <button type="submit" disabled={loading} aria-live="polite">
            {loading ? "Signing in..." : "Sign in"}
          </button>

          {message && <p role="alert" className="login-message">{message}</p>}
        </form>

        <p className="login-client-link">Looking for your invoices or services? <Link href="/account">Sign in as a client</Link> · <Link href="/">Return to home page</Link></p>
      </section>
    </main>
  );
}
