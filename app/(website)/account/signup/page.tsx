import Link from "next/link";
import { redirect } from "next/navigation";
import { AccountForm } from "../forms";
import { clientGoogleEnabled, clientSignupEnabled } from "../settings";

export default function ClientSignup() {
  if (!clientSignupEnabled()) redirect("/account");
  return (
    <div className="site-card client-auth">
      <h1>Create your client account</h1>
      <p>Use an email address you can access. We’ll send you a confirmation link. You can add contact details and email preferences after signing in.</p>
      <AccountForm kind="signup" />
      {clientGoogleEnabled() && <AccountForm kind="google" />}
      <p>Already registered? <Link href="/account">Sign in</Link></p>
      <p><Link href="/privacy">Privacy information</Link></p>
    </div>
  );
}
