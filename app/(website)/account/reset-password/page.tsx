import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { AccountForm } from "../forms";
import { isRecoveryToken, recoveryTokenCookie } from "../reset-request";
import { clientAccountsEnabled } from "../settings";

export default async function ResetPassword() {
  if (!clientAccountsEnabled()) redirect("/account");
  if (!isRecoveryToken((await cookies()).get(recoveryTokenCookie)?.value)) {
    const client = await createClient();
    const { data: { user } } = await client.auth.getUser();
    if (!user) redirect("/account/forgot-password");
  }
  return (
    <div className="site-card client-auth">
      <h1>Choose a new password</h1>
      <AccountForm kind="reset" />
    </div>
  );
}
