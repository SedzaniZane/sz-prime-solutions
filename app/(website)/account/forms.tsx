"use client";

import { useActionState, useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { sendPasswordReset, signIn, signInWithGoogle, signOut, signUp, updatePassword } from "./actions";
import { resetCooldownSeconds, resetRequestMessage } from "./reset-request";

type FormKind = "signin" | "signup" | "reset" | "google";
const forms = {
  signin: { run: signIn, label: "Sign in", busy: "Signing in…" },
  signup: { run: signUp, label: "Create account", busy: "Creating account…" },
  reset: { run: updatePassword, label: "Update password", busy: "Updating password…" },
  google: { run: signInWithGoogle, label: "Continue with Google", busy: "Opening Google…" },
};

function Submit({ label, busy }: { label: string; busy: string }) {
  const { pending } = useFormStatus();
  return <button className="site-button" type="submit" disabled={pending} aria-live="polite">
    {pending ? busy : label}
  </button>;
}

export function AccountForm({ kind }: { kind: FormKind }) {
  const { run, label, busy } = forms[kind];
  const [message, action] = useActionState(run, null);
  const passwordChange = kind === "signup" || kind === "reset";

  return (
    <form action={action} className="site-form">
      {kind === "signup" && <label>Your name<input name="name" autoComplete="name" maxLength={100} required /></label>}
      {kind !== "reset" && kind !== "google" && (
        <label>Email address<input name="email" type="email" autoComplete="username" maxLength={254} required /></label>
      )}
      {kind === "signin" && (
        <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
      )}
      {passwordChange && (
        <>
          <label>New password<input name="password" type="password" autoComplete="new-password" minLength={12} required /></label>
          <label>Confirm password<input name="confirmation" type="password" autoComplete="new-password" minLength={12} required /></label>
          <p className="client-form-hint">Use at least 12 characters.</p>
        </>
      )}
      <Submit label={label} busy={busy} />
      {message && <p role={message.kind === "error" ? "alert" : "status"}
        className={message.kind === "error" ? "site-form-error" : "client-form-hint"}>{message.text}</p>}
    </form>
  );
}

export function PasswordResetRequestForm({ initialRetryAt }: { initialRetryAt: number }) {
  const [message, action, pending] = useActionState(sendPasswordReset, null);
  const [email, setEmail] = useState("");
  const [now, setNow] = useState(0);
  const retryAt = message?.retryAt ?? initialRetryAt;
  const seconds = Math.max(0, Math.min(resetCooldownSeconds, Math.ceil((retryAt - now) / 1000)));

  useEffect(() => {
    if (!retryAt) return;
    setNow(Date.now());
    const timer = window.setInterval(() => {
      const currentTime = Date.now();
      setNow(currentTime);
      if (currentTime >= retryAt) window.clearInterval(timer);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [retryAt]);

  let label = retryAt ? "Resend link" : "Send reset link";
  if (pending) label = "Sending link…";
  else if (seconds) label = `Resend link in ${seconds} s`;

  const feedback = message?.text ?? (initialRetryAt ? resetRequestMessage : "");
  return (
    <form action={action} className="site-form">
      <label>Email address
        <input name="email" type="email" autoComplete="username" maxLength={254}
          value={email} onChange={(event) => setEmail(event.target.value)} required />
      </label>
      <button className="site-button" type="submit" disabled={pending || seconds > 0}>{label}</button>
      {feedback && <p role={message?.kind === "error" ? "alert" : "status"}
        className={message?.kind === "error" ? "site-form-error" : "client-form-hint"}>{feedback}</p>}
    </form>
  );
}

export function SignOutForm() {
  return <form action={signOut}><Submit label="Sign out" busy="Signing out…" /></form>;
}
