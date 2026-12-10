import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { PasswordResetRequestForm } from "../forms";
import { activeResetDeadline, resetCooldownCookie } from "../reset-request";
import { clientAccountsEnabled } from "../settings";

export default async function ForgotPassword() {
  if (!clientAccountsEnabled()) redirect("/account");
  const initialRetryAt = activeResetDeadline((await cookies()).get(resetCooldownCookie)?.value);
  return (
    <div className="site-card client-auth">
      <h1>Reset your password</h1>
      <p>Enter the email address you use for your client account.</p>
      <PasswordResetRequestForm initialRetryAt={initialRetryAt} />
      <Link href="/account">Back to sign in</Link>
    </div>
  );
}
