"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { signIn, signOut } from "./actions";

function Submit({ label, busy }: { label: string; busy: string }) {
  const { pending } = useFormStatus();
  return <button className="site-button" type="submit" disabled={pending} aria-live="polite">
    {pending ? busy : label}
  </button>;
}

export function SignInForm() {
  const [message, action] = useActionState(signIn, null);
  return (
    <form action={action} className="site-form">
      <label>Email address<input name="email" type="email" autoComplete="username" required /></label>
      <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
      <Submit label="Sign in" busy="Signing in…" />
      {message && <p role="alert" className="site-form-error">{message}</p>}
    </form>
  );
}

export function SignOutForm() {
  return <form action={signOut} className="site-actions"><Submit label="Sign out" busy="Signing out…" /></form>;
}
