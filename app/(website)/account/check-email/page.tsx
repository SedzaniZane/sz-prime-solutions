import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignupCodeForm, SignupLinkForm } from "../forms";
import { clientAccountsEnabled, clientRecoveryEnabled } from "../settings";
import { signupEmailCookie, signupTokenCookie } from "../signup-confirmation";

export default async function CheckSignupEmail({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  if (!clientAccountsEnabled()) redirect("/account");
  const { notice } = await searchParams;
  const cookieStore = await cookies();
  const email = cookieStore.get(signupEmailCookie)?.value ?? "";
  const confirmLink = notice === "confirm-link" && !!cookieStore.get(signupTokenCookie)?.value;

  return (
    <div className="site-card client-auth">
      <h1>{confirmLink ? "Confirm your email address" : "Check your email"}</h1>
      <p>Confirm your email address to finish creating your client account.</p>
      {confirmLink ? <SignupLinkForm /> : (
        <p>Open the confirmation link or enter your email code below. Check your spam folder if the email hasn’t arrived.</p>
      )}
      {notice === "invalid-link" && (
        <p className="site-form-error" role="alert">We couldn’t use that link. Try the code from your email, or sign in if you’ve already confirmed.</p>
      )}
      <SignupCodeForm initialEmail={email} />
      <div className="client-account-links">
        <Link href="/account/signup">Back to account creation</Link>
        <Link href="/account">Already confirmed? Sign in</Link>
        {clientRecoveryEnabled() && <Link href="/account/forgot-password">Reset your password</Link>}
      </div>
    </div>
  );
}
