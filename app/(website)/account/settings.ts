import "server-only";
import { siteOrigin } from "@/lib/site-url";

export const clientAccountsEnabled = () => process.env.CLIENT_ACCOUNTS_ENABLED === "true";
export const clientSignupEnabled = () => clientAccountsEnabled() && process.env.CLIENT_SIGNUP_ENABLED === "true";
export const clientGoogleEnabled = () => clientSignupEnabled() && process.env.CLIENT_GOOGLE_ENABLED === "true";

const clientPreviewOrigin = /^https:\/\/deploy-preview-\d+--sz-prime-solutions-sd53\.netlify\.app$/;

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
