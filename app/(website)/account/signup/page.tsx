import Link from "next/link";
import { AccountForm } from "../forms";
import { clientGoogleEnabled, clientSignupEnabled } from "../settings";

export default function ClientSignup() {
  const signupEnabled = clientSignupEnabled();
  return (
    <div className="site-card client-auth">
      <h1>Create your client account</h1>
      {signupEnabled ? (
        <>
          <p>Use an email address you can access. We’ll email you a confirmation link and code. You can add contact details and email preferences after signing in.</p>
          <AccountForm kind="signup" />
          {clientGoogleEnabled() && <AccountForm kind="google" />}
        </>
      ) : (
        <p>Online registration is currently paused. <Link href="/contact">Contact us</Link> for help setting up your account.</p>
      )}
      <p>Already registered? <Link href="/account">Sign in</Link></p>
      <p><Link href="/privacy">Privacy information</Link></p>
    </div>
  );
}
