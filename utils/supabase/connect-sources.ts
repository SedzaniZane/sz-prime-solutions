/** Permit the configured hosted Supabase project only; never interpolate raw input into CSP. */
export function supabaseConnectSources(value: string | undefined): string[] {
  if (!value) return [];
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || !/^[a-z0-9]+\.supabase\.co$/.test(url.hostname)
      || url.username || url.password || url.port || url.pathname !== "/" || url.search || url.hash) return [];
    return [url.origin, `wss://${url.hostname}`];
  } catch {
    return [];
  }
}
