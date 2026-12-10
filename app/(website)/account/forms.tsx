"use client";

import { useActionState, useEffect, useId, useState } from "react";
import { useFormStatus } from "react-dom";
import { sendPasswordReset, signIn, signInWithGoogle, signOut, signUp, updatePassword, verifySignupCode, resendSignupEmail, verifySignupLink } from "./actions";
import { resetCooldownSeconds, resetRequestMessage } from "./reset-request";

import { emailPattern, isAccountPassword, passwordRules } from "./credentials";
import { defaultPhoneRegion, phoneRegions } from "./phone";

type FormKind = "signin" | "signup" | "reset" | "google";
const forms = {
  signin: { run: signIn, label: "Sign in", busy: "Signing in…" },
  signup: { run: signUp, label: "Create account", busy: "Creating account…" },
  reset: { run: updatePassword, label: "Update password", busy: "Updating password…" },
  google: { run: signInWithGoogle, label: "Continue with Google", busy: "Opening Google…" },
};

function Submit({ label, busy, showPersonIcon = false }: { label: string; busy: string; showPersonIcon?: boolean }) {
  const { pending } = useFormStatus();
  return <button className="site-button" type="submit" disabled={pending} aria-live="polite">
    {showPersonIcon && (
      <svg className="client-submit-icon" aria-hidden="true" focusable="false" width="20" height="20"
        viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
        <circle cx="12" cy="7" r="3.5" />
        <path d="M5 20v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1" />
      </svg>
    )}
    {pending ? busy : label}
  </button>;
}

function PasswordField({ label, name, isNew = false, description, invalid, onInput }: {
  label: string;
  name: string;
  isNew?: boolean;
  description?: string;
  invalid?: boolean;
  onInput?: (value: string) => void;
}) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  return (
    <div className="client-password-field">
      <label htmlFor={id}>{label}</label>
      <div className="client-password-input">
        <input id={id} name={name} type={visible ? "text" : "password"}
          autoComplete={isNew ? "new-password" : "current-password"}
          minLength={isNew ? 8 : undefined} aria-describedby={description} aria-invalid={invalid}
          spellCheck={false} autoCapitalize="none" required
          onInput={(event) => onInput?.(event.currentTarget.value)} />
        <button type="button" className="client-password-toggle" aria-controls={id}
          aria-label={(visible ? "Hide " : "Show ") + label.toLowerCase()}
          onClick={() => setVisible(!visible)}>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
            <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" />
            <circle cx="12" cy="12" r="2.5" />
            {visible && <path d="m3 3 18 18" />}
          </svg>
        </button>
      </div>
    </div>
  );
}

function NewPasswordFields() {
  const rulesId = useId();
  const matchId = useId();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const validPassword = isAccountPassword(password);
  const matches = confirmation === password;
  return (
    <>
      <PasswordField label="New password" name="password" isNew description={rulesId}
        invalid={password !== "" && !validPassword} onInput={setPassword} />
      <p id={rulesId} className="client-form-hint">{passwordRules}</p>
      <PasswordField label="Confirm new password" name="confirmation" isNew description={matchId}
        invalid={confirmation !== "" && !matches} onInput={setConfirmation} />
      <p id={matchId} aria-live="polite" className={confirmation && !matches ? "site-form-error" : "client-form-hint"}>
        {confirmation ? (matches ? "Passwords match." : "Passwords don’t match.") : "Enter the same password again."}
      </p>
    </>
  );
}

function SignupPhoneFields() {
  const [region, setRegion] = useState(defaultPhoneRegion);
  return (
    <>
      <label>Country or region
        <select name="phone_region" autoComplete="tel-country-code" value={region}
          onChange={(event) => setRegion(event.target.value)}>
          {phoneRegions.map((item) => (
            <option key={item.region} value={item.region}>{item.name} ({item.diallingCode})</option>
          ))}
        </select>
      </label>
      <label>Cell phone number (optional)
        <input name="mobile_phone" type="tel" autoComplete="tel-national" maxLength={40} />
      </label>
      <p className="client-form-hint">We use this number for service contact. Account verification is sent by email.</p>
    </>
  );
}

export function AccountForm({ kind }: { kind: FormKind }) {
  const { run, label, busy } = forms[kind];
  const [message, action] = useActionState(run, null);
  const passwordChange = kind === "signup" || kind === "reset";

  return (
    <form action={action} className="site-form">
      {kind === "signup" && <label>Your name<input name="name" autoComplete="name" maxLength={100} required /></label>}
      {kind !== "reset" && kind !== "google" && (
        <label>Email address<input name="email" type="email" pattern={emailPattern} autoComplete="username" maxLength={254} required /></label>
      )}
      {kind === "signup" && (
        <label>Confirm email address<input name="email_confirmation" type="email" pattern={emailPattern} autoComplete="off"
          maxLength={254} required /></label>
      )}
      {kind === "signup" && <SignupPhoneFields />}
      {kind === "signin" && (
        <PasswordField label="Password" name="password" />
      )}
      {passwordChange && <NewPasswordFields />}
      <Submit label={label} busy={busy} showPersonIcon={kind === "signin"} />
      {message && <p role={message.kind === "error" ? "alert" : "status"}
        className={message.kind === "error" ? "site-form-error" : "client-form-hint"}>{message.text}</p>}
    </form>
  );
}

export function SignupCodeForm({ initialEmail }: { initialEmail: string }) {
  const [message, action, verifying] = useActionState(verifySignupCode, null);
  const [resendMessage, resendAction, resending] = useActionState(resendSignupEmail, null);
  const [email, setEmail] = useState(initialEmail);
  const [operation, setOperation] = useState<"verify" | "resend">("verify");
  const feedback = operation === "resend" ? resendMessage : message;

  return (
    <form action={action} className="site-form">
      <label>Email address
        <input name="email" type="email" pattern={emailPattern} autoComplete="email" maxLength={254}
          value={email} onChange={(event) => setEmail(event.target.value)} required />
      </label>
      <label>Verification code
        <input name="token" type="text" inputMode="numeric" autoComplete="one-time-code"
          pattern="[0-9]{6,10}" minLength={6} maxLength={10} required />
      </label>
      <button type="submit" className="site-button" disabled={verifying || resending} onClick={() => setOperation("verify")}>
        {verifying ? "Verifying email…" : "Verify email"}
      </button>
      <button type="submit" className="site-button client-resend-email" formAction={resendAction} formNoValidate
        disabled={resending || verifying} onClick={() => setOperation("resend")}>
        {resending ? "Requesting email…" : "Resend confirmation email"}
      </button>
      {feedback && <p className={feedback.kind === "error" ? "site-form-error" : "client-form-hint"}
        role={feedback.kind === "error" ? "alert" : "status"}>{feedback.text}</p>}
    </form>
  );
}

export function SignupLinkForm() {
  const [message, action] = useActionState(verifySignupLink, null);
  return (
    <form action={action} className="site-form">
      <Submit label="Confirm email address" busy="Confirming email…" />
      {message && <p className="site-form-error" role="alert">{message.text}</p>}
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
        <input name="email" type="email" pattern={emailPattern} autoComplete="username" maxLength={254}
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
