"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";

export async function staffSignIn(_previous: string, form: FormData): Promise<string> {
  const rawEmail = form.get("email");
  const password = form.get("password");
  const email = typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";
  if (!email || email.length > 254 || !password || typeof password !== "string" || password.length > 256) {
    return "Enter your email address and password.";
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      if (error.status === 429) return "Too many sign-in attempts. Wait a few minutes and try again.";
      if (!error.status || error.status >= 500) return "Sign-in is temporarily unavailable. Try again shortly.";
      return "Check your email address and password, then try again.";
    }
  } catch {
    return "Sign-in is temporarily unavailable. Try again shortly.";
  }

  // Existing /ops middleware independently checks staff status and MFA.
  redirect("/ops");
}
