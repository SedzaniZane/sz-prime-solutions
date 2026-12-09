import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { clientAccountsEnabled, clientCallbackUrl } from "../settings";

export async function GET(request: NextRequest) {
  const callback = clientCallbackUrl();
  const go = (path: string) => NextResponse.redirect(new URL(path, callback));
  if (!clientAccountsEnabled()) return go("/account");

  const code = request.nextUrl.searchParams.get("code");
  if (!code) return go("/account?notice=invalid-link");

  try {
    const client = await createClient();
    const { data, error } = await client.auth.exchangeCodeForSession(code);
    if (error || !data.user) return go("/account?notice=invalid-link");
    return go(request.nextUrl.searchParams.get("intent") === "recovery"
      ? "/account/reset-password"
      : "/account");
  } catch {
    return go("/account?notice=invalid-link");
  }
}
