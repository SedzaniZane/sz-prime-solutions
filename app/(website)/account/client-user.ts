import "server-only";
import { cache } from "react";
import { createClient } from "@/utils/supabase/server";
import { clientAccountsEnabled } from "./settings";

export const getVerifiedClient = cache(async () => {
  if (!clientAccountsEnabled()) return null;
  const client = await createClient();
  const { data: { user } } = await client.auth.getUser();
  return user?.email && user.email_confirmed_at ? user : null;
});
