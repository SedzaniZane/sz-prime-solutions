"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { sendPasswordReset, signIn, signInWithGoogle, signOut, signUp, updatePassword } from "./actions";

type FormKind = "signin" | "signup" | "forgot" | "reset" | "google";
const forms = {
  signin: { run: signIn, label: "Sign in", busy: "Signing in…" },
  signup: { run: signUp, label: "Create account", busy: "Creating account…" },
  forgot: { run: sendPasswordReset, label: "Send reset link", busy: "Sending link…" },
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

export function SignOutForm() {
  return <form action={signOut}><Submit label="Sign out" busy="Signing out…" /></form>;
}
