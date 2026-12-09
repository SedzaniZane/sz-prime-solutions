import { billingContact } from "@/lib/billing-contact";
import { createClient } from "@/utils/supabase/server";
import { SignInForm, SignOutForm } from "./forms";

export const metadata = { title: "Client account | SZ Prime Solutions", robots: { index: false, follow: false } };

export default async function Account() {
  const { email } = billingContact();
  const enabled = process.env.CLIENT_ACCOUNTS_ENABLED === "true";
  const user = enabled ? (await (await createClient()).auth.getUser()).data.user : null;

  return (
    <section className="site-wrap site-page site-prose">
      <h1>{user ? "Your account" : "Client account"}</h1>
      {user ? (
        <>
          <p>Signed in as <strong>{user.email}</strong>.</p>
          <p>For help with an enquiry, quote or invoice, contact us with your reference number.</p>
          <SignOutForm />
        </>
      ) : enabled ? (
        <>
          <p>Sign in with the email address you were invited to use.</p>
          <SignInForm />
        </>
      ) : (
        <p>Client sign-in is currently unavailable. You can still contact us for help with your service, quote or invoice.</p>
      )}
      <p><a href={`mailto:${email}?subject=Client%20account%20help`}>Get account help</a></p>
    </section>
  );
}
