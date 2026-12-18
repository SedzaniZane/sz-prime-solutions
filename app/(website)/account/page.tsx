import Link from "next/link";
import { billingContact } from "@/lib/billing-contact";
import { getVerifiedClient } from "./client-user";
import { AccountForm, SignOutForm } from "./forms";
import { clientAccountsEnabled, clientGoogleEnabled, clientRecoveryEnabled, clientSignupEnabled } from "./settings";

const accountLinks = [
  { href: "/account/profile", label: "Profile and preferences", description: "Manage your contact details, service address and email choices." },
  { href: "/account/invoices", label: "Invoices", description: "See invoices linked to your client account." },
  { href: "/account/requests#request-quote", label: "Request a quote", description: "Send the team your service details and see your requests." },
  { href: "/account/requests", label: "My requests", description: "Check the status and reference of each quote request you submitted." },
  { href: "/services", label: "Browse services", description: "Explore cleaning, moving, property and business services." },
  { href: "/contact", label: "Get support", description: "Ask about an existing request, quote or payment." },
];

export default async function Account({ searchParams }: {
  searchParams: Promise<{ notice?: string }>;
}) {
  const { email } = billingContact();
  const enabled = clientAccountsEnabled();
  const user = await getVerifiedClient();

  const { notice } = await searchParams;

  if (user) {
    const fullName = user.user_metadata.full_name ?? user.user_metadata.name;
    const name = typeof fullName === "string" ? fullName.trim().slice(0, 100) : "";
    return (
      <>
        <div className="client-account-heading">
          <div>
            <h1>{name ? `Welcome, ${name}` : "Welcome to your client account"}</h1>
            <p>Signed in as <strong>{user.email}</strong></p>
          </div>
          <SignOutForm />
        </div>
        {notice === "email-confirmed" && user.email_confirmed_at && (
          <div className="site-card client-verification-success" role="status">
            <h2>Thanks for confirming your email</h2>
            <p>Your client account is ready. You can add your contact details and preferences whenever you’re ready.</p>
            <Link href="/account/profile">Complete your profile</Link>
          </div>
        )}
        {notice === "profile-saved" && (
          <div className="site-card client-verification-success" role="status">
            <h2>Profile saved</h2>
            <p>Your contact details and preferences have been updated.</p>
          </div>
        )}
        <div className="site-grid client-account-grid">
          {accountLinks.map(({ href, label, description }) => (
            <article className="site-card" key={label}>
              <h2><Link href={href}>{label}</Link></h2>
              <p>{description}</p>
            </article>
          ))}
        </div>
      </>
    );
  }

  return (
    <div className="site-card client-auth">
      <h1>Client sign in</h1>
      {enabled ? (
        <>
          {notice === "invalid-link" && <p role="alert" className="site-form-error">
            We couldn’t use that link. Try signing in or contact us for help.
          </p>}
          <p>Sign in to view your invoices and access SZ Prime services.</p>
          <AccountForm kind="signin" />
          {clientGoogleEnabled() && <AccountForm kind="google" />}
          <div className="client-account-links client-signin-options">
            {clientSignupEnabled() ? <Link className="client-create-account" href="/account/signup">Create account</Link> : (
              <Link className="client-create-account" href="/contact">Request a quote</Link>
            )}
            {clientRecoveryEnabled() && <Link href="/account/forgot-password">Forgot your password?</Link>}
          </div>
        </>
      ) : (
        <p>Client sign-in is currently unavailable. You can still contact us for help with a service, quote or invoice.</p>
      )}
      <div className="client-account-links client-account-help">
        <a href={`mailto:${email}?subject=Client%20account%20help`}>Get account help</a>
        <Link href="/login">Staff Operations sign in</Link>
      </div>
    </div>
  );
}
