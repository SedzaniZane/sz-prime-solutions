import Link from "next/link";
import { redirect } from "next/navigation";
import { AccountForm } from "../forms";
import { clientAccountsEnabled } from "../settings";

export default function ForgotPassword() {
  if (!clientAccountsEnabled()) redirect("/account");
  return (
    <div className="site-card client-auth">
      <h1>Reset your password</h1>
      <p>Enter the email address you use for your client account.</p>
      <AccountForm kind="forgot" />
      <Link href="/account">Back to sign in</Link>
    </div>
  );
}
