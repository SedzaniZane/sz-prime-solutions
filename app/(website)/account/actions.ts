"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";

export async function signIn(_previous: string | null, form: FormData) {
  if (process.env.CLIENT_ACCOUNTS_ENABLED !== "true") {
    return "Client sign-in is currently unavailable. Please contact us for help.";
  }

  const email = form.get("email");
  const password = form.get("password");
  if (typeof email !== "string" || !email.trim() || typeof password !== "string" || !password) {
    return "Enter your email address and password.";
  }

  try {
    const client = await createClient();
    const { error } = await client.auth.signInWithPassword({ email: email.trim(), password });
    if (error) {
      if (error.status === 429) return "Too many attempts. Wait a few minutes before trying again.";
      if (error.status && error.status >= 500) return "Sign-in is temporarily unavailable. Try again shortly.";
      return "We couldn’t sign you in. Check your details or contact us for help.";
    }
  } catch {
    return "Sign-in is temporarily unavailable. Try again shortly.";
  }

  redirect("/account");
}

export async function signOut() {
  const client = await createClient();
  const { error } = await client.auth.signOut({ scope: "local" });
  if (error) throw new Error("Client sign-out failed");
  redirect("/account");
}
