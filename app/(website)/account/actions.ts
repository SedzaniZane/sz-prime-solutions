"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { activeResetDeadline, isRecoveryToken, recoveryTokenCookie, resetCooldownCookie, resetCooldownSeconds, resetRequestMessage } from "./reset-request";
import { clientAccountsEnabled, clientCallbackUrl, clientGoogleEnabled, clientRecoveryEnabled, clientSignupEnabled } from "./settings";

import { signupCheckPath, signupEmailCookie, signupSuccessPath, signupTokenCookie } from "./signup-confirmation";
import { isAccountEmail, isAccountPassword, passwordHint } from "./credentials";
import { accountPhone } from "./phone";
import { sendClientWelcomeEmail } from "./welcome-email";

type AuthMessage = { kind: "error" | "success"; text: string; retryAt?: number } | null;
type AuthError = { status?: number; code?: string };

const unavailable = "Client sign-in is currently unavailable. Please contact us for help.";

function error(text: string): AuthMessage {
  return { kind: "error", text };
}

function failure(problem: AuthError, fallback: string): AuthMessage {
  if (problem.status === 429 || problem.code === "over_email_send_rate_limit") {
    return error("Too many attempts. Wait a few minutes and try again.");
  }
  return error((problem.status ?? 0) >= 500 ? "Account access is temporarily unavailable. Try again shortly." : fallback);
}

function field(form: FormData, name: string) {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
}

function emailAddress(form: FormData) {
  const email = field(form, "email").trim().toLowerCase();
  return isAccountEmail(email) ? email : "";
}

function newPassword(form: FormData) {
  const password = field(form, "password");
  return isAccountPassword(password) && password === field(form, "confirmation") ? password : "";
}

export async function signIn(_previous: AuthMessage, form: FormData): Promise<AuthMessage> {
  if (!clientAccountsEnabled()) return error(unavailable);
  const email = emailAddress(form);
  const password = field(form, "password");
  if (!email || !password || password.length > 256) return error("Enter your email address and password.");

  try {
    const client = await createClient();
    const result = await client.auth.signInWithPassword({ email, password });
    if (result.error) return failure(result.error, "We couldn’t sign you in. Check your details and confirm your email if you recently signed up.");
  } catch {
    return error("Sign-in is temporarily unavailable. Try again shortly.");
  }

  redirect("/account");
}

export async function signUp(_previous: AuthMessage, form: FormData): Promise<AuthMessage> {
  if (!clientSignupEnabled()) return error("Online registration is currently unavailable. Please contact us for help.");
  const name = field(form, "name").trim();
  const email = emailAddress(form);
  const password = newPassword(form);
  if (!name || name.length > 100 || !email) return error("Enter your name and a valid email address.");
  if (email.toLowerCase() !== field(form, "email_confirmation").trim().toLowerCase()) {
    return error("Enter the same email address in both fields.");
  }
  if (!password) return error(passwordHint);
  const rawPhone = field(form, "mobile_phone").trim();
  const phone = accountPhone(rawPhone, field(form, "phone_region"));
  if (rawPhone && !phone) return error("Enter a valid cell phone number for the selected country or region.");

  try {
    const client = await createClient();
    const callback = new URL(clientCallbackUrl());
    callback.searchParams.set("intent", "signup");
    const result = await client.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: callback.href, data: { full_name: name, ...(phone ? { mobile_phone: phone } : {}) } },
    });
    if (result.error && !["user_already_exists", "email_exists"].includes(result.error.code ?? "")) {
      return failure(result.error, "We couldn’t start registration. Check your details or contact us for help.");
    }
    if (result.data.session) await client.auth.signOut({ scope: "local" });
  } catch {
    return error("Registration is temporarily unavailable. Try again shortly.");
  }

  (await cookies()).set(signupEmailCookie, email, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: signupCheckPath,
    maxAge: 3600,
  });
  redirect(signupCheckPath);
}

export async function verifySignupCode(_previous: AuthMessage, form: FormData): Promise<AuthMessage> {
  if (!clientAccountsEnabled()) return error(unavailable);

  const email = emailAddress(form);
  const token = field(form, "token").trim();
  if (!email || !/^[0-9]{6,10}$/.test(token)) return error("Enter your email address and the code from your confirmation email.");

  try {
    const client = await createClient();
    const { data, error: problem } = await client.auth.verifyOtp({ email, token, type: "email" });
    if (problem) return failure(problem, "That code is invalid or has expired. Check your email and try again.");
    if (!data.session || !data.user?.email_confirmed_at) return error("We couldn’t verify your email address.");
    await sendClientWelcomeEmail(data.user);
  } catch {
    return error("Email verification is temporarily unavailable. Try again shortly.");
  }

  (await cookies()).set(signupEmailCookie, "", { path: signupCheckPath, maxAge: 0 });
  redirect(signupSuccessPath);
}

export async function resendSignupEmail(_previous: AuthMessage, form: FormData): Promise<AuthMessage> {
  if (!clientSignupEnabled()) return error("Online registration is currently unavailable.");
  const email = emailAddress(form);
  if (!email) return error("Enter the email address you used to sign up.");

  try {
    const client = await createClient();
    const callback = new URL(clientCallbackUrl());
    callback.searchParams.set("intent", "signup");
    const { error: problem } = await client.auth.resend({
      type: "signup",
      email,
      options: { emailRedirectTo: callback.href },
    });
    if (problem && (problem.status === 429 || (problem.status ?? 0) >= 500)) {
      return failure(problem, "We couldn’t send another confirmation email. Try again shortly.");
    }
  } catch {
    return error("We couldn’t send another confirmation email. Try again shortly.");
  }
  return { kind: "success", text: "If this email is awaiting verification, we’ll send another message. If you already verified it, you can sign in." };
}

export async function verifySignupLink(_previous: AuthMessage, _form: FormData): Promise<AuthMessage> {
  if (!clientAccountsEnabled()) return error(unavailable);
  const cookieStore = await cookies();
  const token = cookieStore.get(signupTokenCookie)?.value;
  if (!isRecoveryToken(token)) redirect(`${signupCheckPath}?notice=invalid-link`);

  try {
    const client = await createClient();
    const { data, error: problem } = await client.auth.verifyOtp({ token_hash: token, type: "email" });
    if (problem && (problem.status === 429 || (problem.status ?? 0) >= 500)) {
      return failure(problem, "We couldn’t verify the link. Try again shortly.");
    }
    if (!data.session || !data.user?.email_confirmed_at) return error("That link has expired or was already used. Try the code from your email.");
    await sendClientWelcomeEmail(data.user);
  } catch {
    return error("We couldn’t verify the link. Try again shortly.");
  }

  cookieStore.set(signupTokenCookie, "", { path: signupCheckPath, maxAge: 0 });
  cookieStore.set(signupEmailCookie, "", { path: signupCheckPath, maxAge: 0 });
  redirect(signupSuccessPath);
}

export async function signInWithGoogle(_previous: AuthMessage, _form: FormData): Promise<AuthMessage> {
  if (!clientGoogleEnabled()) return error("Google sign-in is currently unavailable.");
  let url: string;
  try {
    const client = await createClient();
    const result = await client.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: clientCallbackUrl() },
    });
    if (result.error || !result.data.url) return error("Google sign-in couldn’t start. Try signing in with email.");
    url = result.data.url;
  } catch {
    return error("Google sign-in couldn’t start. Try signing in with email.");
  }
  redirect(url);
}

export async function sendPasswordReset(_previous: AuthMessage, form: FormData): Promise<AuthMessage> {
  if (!clientRecoveryEnabled()) return error(unavailable);
  const email = emailAddress(form);
  if (!email) return error("Enter a valid email address.");

  const cookieStore = await cookies();
  const existingDeadline = activeResetDeadline(cookieStore.get(resetCooldownCookie)?.value);
  if (existingDeadline) {
    return { kind: "success", text: resetRequestMessage, retryAt: existingDeadline };
  }

  try {
    const client = await createClient();
    const callback = new URL(clientCallbackUrl());
    callback.searchParams.set("intent", "recovery");
    const { error: problem } = await client.auth.resetPasswordForEmail(email, { redirectTo: callback.href });
    if (problem && (problem.status === 429 || (problem.status ?? 0) >= 500)) {
      return failure(problem, "We couldn’t start password recovery. Try again shortly.");
    }
  } catch {
    return error("Password recovery is temporarily unavailable. Try again shortly.");
  }

  const retryAt = Date.now() + resetCooldownSeconds * 1000;
  cookieStore.set(resetCooldownCookie, String(retryAt), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/account/forgot-password",
    maxAge: resetCooldownSeconds,
  });
  return { kind: "success", text: resetRequestMessage, retryAt };
}

export async function updatePassword(_previous: AuthMessage, form: FormData): Promise<AuthMessage> {
  if (!clientAccountsEnabled()) return error(unavailable);
  const password = newPassword(form);
  if (!password) return error(passwordHint);

  const cookieStore = await cookies();
  const recoveryToken = cookieStore.get(recoveryTokenCookie)?.value;
  if (recoveryToken && !isRecoveryToken(recoveryToken)) {
    redirect("/account/forgot-password?notice=invalid-link");
  }

  let rejected = false;
  try {
    const client = await createClient();
    if (isRecoveryToken(recoveryToken)) {
      const { data, error: problem } = await client.auth.verifyOtp({ token_hash: recoveryToken, type: "recovery" });
      if (problem && ((problem.status ?? 0) >= 500 || problem.status === 429)) {
        return failure(problem, "We couldn’t verify the reset link. Try again shortly.");
      }
      rejected = !data.session;
      cookieStore.set(recoveryTokenCookie, "", { path: "/account/reset-password", maxAge: 0 });
    } else {
      const { data: { user } } = await client.auth.getUser();
      rejected = !user;
    }

    if (!rejected) {
      const result = await client.auth.updateUser({ password });
      if (result.error) return failure(result.error, "We couldn’t update your password. Try a different password or request a new reset link.");
    }
  } catch {
    return error("We couldn’t update your password. Try again shortly.");
  }

  if (rejected) redirect("/account/forgot-password?notice=invalid-link");
  redirect("/account");
}

export async function signOut() {
  const client = await createClient();
  const { error: problem } = await client.auth.signOut({ scope: "local" });
  if (problem) throw new Error("Client sign-out failed");
  redirect("/account");
}
