import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignupCodeForm } from "../forms";
import { clientAccountsEnabled } from "../settings";
import { signupEmailCookie } from "../signup-confirmation";

export default async function CheckSignupEmail({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  if (!clientAccountsEnabled()) redirect("/account");
  const { notice } = await searchParams;
  const email = (await cookies()).get(signupEmailCookie)?.value ?? "";

  return (
    <div className="site-card client-auth">
      <h1>Check your email</h1>
      <p>Confirm your email address to finish creating your client account.</p>
      <p>
        Open the confirmation link in the browser you used to sign up, or enter the code from the email below.
        Check your spam folder if the email hasn’t arrived.
      </p>
      {notice === "invalid-link" && (
        <p className="site-form-error" role="alert">We couldn’t use that link. Try the code from your email, or sign in if you’ve already confirmed.</p>
      )}
      <SignupCodeForm initialEmail={email} />
      <div className="client-account-links">
        <Link href="/account/signup">Back to account creation</Link>
        <Link href="/account">Already confirmed? Sign in</Link>
      </div>
    </div>
  );
}
