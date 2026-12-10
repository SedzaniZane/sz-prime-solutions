import "server-only";
import type { User } from "@supabase/supabase-js";
import { clientCallbackUrl } from "./settings";

const recentConfirmationMs = 10 * 60 * 1000;
const subject = "Welcome to SZ Prime Solutions!";

export async function sendClientWelcomeEmail(user: User) {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const sender = process.env.CLIENT_WELCOME_FROM?.trim();
  const confirmedAt = Date.parse(user.email_confirmed_at ?? "");
  const confirmationAge = Date.now() - confirmedAt;

  if (!apiKey || !sender || !user.email || !Number.isFinite(confirmationAge) ||
      confirmationAge < 0 || confirmationAge > recentConfirmationMs) return;

  try {
    const accountUrl = new URL("/account", clientCallbackUrl()).href;
    const message = [
      "Hello and welcome!",
      "Thank you for creating an account with SZ Prime Solutions. We’re glad you’re here.",
      "Whether you’re settling into a new home, looking after a property, or getting support for your business, we’d love to help you take the next step.",
      "Your account is ready. You can update your profile, request a service or view your invoices whenever you need to.",
      `Open your client account: ${accountUrl}`,
      "Warm regards,\nThe SZ Prime Solutions team",
    ].join("\n\n");

    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "Idempotency-Key": `client-welcome/${user.id}`,
      },
      body: JSON.stringify({ from: sender, to: [user.email], subject, text: message }),
      signal: AbortSignal.timeout(4000),
    });

    if (!response.ok) console.warn("Client welcome email provider returned HTTP", response.status);
  } catch {
    console.warn("Client welcome email could not be submitted");
  }
}
