import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { isRecoveryToken, recoveryTokenCookie } from "../reset-request";
import { clientAccountsEnabled, clientCallbackUrl } from "../settings";
import { sendClientWelcomeEmail } from "../welcome-email";

import { signupCheckPath, signupEmailCookie, signupSuccessPath, signupTokenCookie } from "../signup-confirmation";

export async function GET(request: NextRequest) {
  const callback = clientCallbackUrl();
  const go = (path: string) => NextResponse.redirect(new URL(path, callback));
  if (!clientAccountsEnabled()) return go("/account");

  const intent = request.nextUrl.searchParams.get("intent");
  const recovery = intent === "recovery";
  const token = request.nextUrl.searchParams.get("token_hash");
  if (recovery && token !== null) {
    if (!isRecoveryToken(token)) return go("/account/forgot-password?notice=invalid-link");

    // Opening the link prepares the form. Saving the new password consumes the token.
    const response = go("/account/reset-password");
    response.headers.set("Cache-Control", "no-store");
    response.cookies.set(recoveryTokenCookie, token, {
      httpOnly: true,
      secure: new URL(callback).protocol === "https:",
      sameSite: "lax",
      path: "/account/reset-password",
      maxAge: 3600,
    });
    return response;
  }

  const invalidLink = intent === "signup" ? `${signupCheckPath}?notice=invalid-link` : "/account?notice=invalid-link";
  if (intent === "signup" && token !== null) {
    if (!isRecoveryToken(token)) return go(invalidLink);
    const response = go(`${signupCheckPath}?notice=confirm-link`);
    response.headers.set("Cache-Control", "no-store");
    response.cookies.set(signupTokenCookie, token, {
      httpOnly: true,
      secure: new URL(callback).protocol === "https:",
      sameSite: "lax",
      path: signupCheckPath,
      maxAge: 3600,
    });
    return response;
  }

  const code = request.nextUrl.searchParams.get("code");
  if (!code) return go(invalidLink);

  try {
    const client = await createClient();
    const { data, error } = await client.auth.exchangeCodeForSession(code);
    if (error || !data.user) return go(invalidLink);
    if (intent === "signup" && data.user.email_confirmed_at) {
      await sendClientWelcomeEmail(data.user);
      const response = go(signupSuccessPath);
      response.cookies.set(signupEmailCookie, "", { path: signupCheckPath, maxAge: 0 });
      return response;
    }
    return go(recovery
      ? "/account/reset-password"
      : "/account");
  } catch {
    return go(invalidLink);
  }
}
