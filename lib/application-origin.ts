import { siteOrigin } from "./site-url";

// Payment return URLs must never come from a caller-controlled Host header.
function httpsOrigin(value: string) {
  const url = new URL(value);
  if (url.protocol !== "https:" || url.username || url.password || url.port || url.pathname !== "/" || url.search || url.hash) {
    throw new Error("Invalid application URL configuration");
  }
  return url;
}

export function applicationOrigin() {
  const context = process.env.SZ_PAYMENT_DEPLOY_CONTEXT;
  if (context === "deploy-preview" || context === "branch-deploy") {
    // Use the trusted build-time deploy URL, not a potentially global APP_URL.
    const value = process.env.SZ_PAYMENT_DEPLOY_ORIGIN;
    const site = process.env.SZ_PAYMENT_DEPLOY_SITE;
    if (!value || !site || !/^[a-z0-9-]+$/.test(site)) {
      throw new Error("Missing Netlify preview origin configuration");
    }
    const url = httpsOrigin(value);
    const suffix = `--${site}.netlify.app`;
    const prefix = url.hostname.slice(0, -suffix.length);
    if (!url.hostname.endsWith(suffix) || !/^[a-z0-9-]+$/.test(prefix)
        || (context === "deploy-preview" && !/^deploy-preview-\d+$/.test(prefix))) {
      throw new Error("Invalid Netlify preview origin configuration");
    }
    return url.origin;
  }
  return httpsOrigin(process.env.APP_URL || siteOrigin).origin;
}
