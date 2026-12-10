import "server-only";
import { siteOrigin } from "@/lib/site-url";

export const clientAccountsEnabled = () => process.env.CLIENT_ACCOUNTS_ENABLED === "true";
const clientPreviewOrigin = /^https:\/\/deploy-preview-(\d+)--sz-prime-solutions-sd53\.netlify\.app$/;
const stagingSupabaseUrl = "https://fdizqujzxkhwgyebsgcb.supabase.co";

export function clientSignupEnabled() {
  const configuredOrigin = process.env.CLIENT_AUTH_ORIGIN?.replace(/\/$/, "") ?? "";
  const stagingSignup = clientPreviewOrigin.exec(configuredOrigin)?.[1] === "36" &&
    process.env.NEXT_PUBLIC_SUPABASE_URL === stagingSupabaseUrl;
  return clientAccountsEnabled() && (process.env.CLIENT_SIGNUP_ENABLED === "true" || stagingSignup);
}
export const clientRecoveryEnabled = () => clientAccountsEnabled() &&
  (clientSignupEnabled() || process.env.CLIENT_RECOVERY_ENABLED === "true");

export const clientGoogleEnabled = () => clientAccountsEnabled() &&
  process.env.CLIENT_SIGNUP_ENABLED === "true" && process.env.CLIENT_GOOGLE_ENABLED === "true";

export function clientCallbackUrl() {
  const allowedOrigins = [siteOrigin, process.env.DEPLOY_PRIME_URL, process.env.DEPLOY_URL]
    .filter((origin): origin is string => Boolean(origin));
  const configured = process.env.CLIENT_AUTH_ORIGIN || siteOrigin;
  const origin = new URL(configured).origin;

  // Netlify build metadata may be absent in the runtime handling the callback.
  if (process.env.NODE_ENV !== "development" && !allowedOrigins.includes(origin) && !clientPreviewOrigin.test(origin)) {
    throw new Error("Client authentication origin must match the public site or current Netlify deployment");
  }

  return new URL("/account/confirm", origin).href;
}
