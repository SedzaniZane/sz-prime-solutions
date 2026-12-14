import Link from "next/link";
import { redirect } from "next/navigation";
import { getVerifiedClient } from "../client-user";
import { clientAccountsEnabled, clientSignupEnabled } from "../settings";
import Breadcrumbs from "../../breadcrumbs";

export const metadata = {
  title: "Sign up or log in | SZ Prime Solutions",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AccountAccess() {
  if (await getVerifiedClient()) redirect("/account");
  const accountsEnabled = clientAccountsEnabled();
  const signupEnabled = clientSignupEnabled();

  return (
    <section>
      <Breadcrumbs current="Sign up or log in" />
      <h1>Sign up or log in</h1>
      <div className="site-grid">
        <article className="site-card">
          <h2>New client</h2>
          {signupEnabled ? (
            <>
              <p>Create a client account to access SZ Prime services.</p>
              <Link href="/account/signup">Create a client account</Link>
            </>
          ) : (
            <>
              <p>Online sign-up is currently unavailable. You can enquire about any service.</p>
              <Link href="/contact">Make an enquiry</Link>
            </>
          )}
        </article>
        <article className="site-card">
          <h2>Existing client</h2>
          <p>{accountsEnabled ? "Sign in with the email address on your client account." : "Client sign-in is currently unavailable. Contact us for help with a request or invoice."}</p>
          {accountsEnabled ? <Link href="/account">Client log in</Link> : <Link href="/contact">Get account help</Link>}
        </article>
        <article className="site-card">
          <h2>Staff</h2>
          <p>For SZ Prime Solutions team members accessing Operations.</p>
          <Link href="/login">Staff log in</Link>
        </article>
      </div>
    </section>
  );
}
