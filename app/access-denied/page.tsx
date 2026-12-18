import Link from "next/link";
import "../login/login.css";

export default function AccessDenied() {
  return (
    <main className="login-shell">
      <section className="login-card">
        <p className="login-eyebrow">SZ PRIME SOLUTIONS • OPERATIONS</p>
        <h1>We love you, but staff only on this side.</h1>
        <p className="login-copy">This area is reserved for authorised SZ Prime staff. If you’re a client, your account and requests are waiting for you on the other side.</p>
        <div className="login-navigation">
          <Link className="login-primary-link" href="/account">Go to my client account</Link>
          <Link href="/">Return to home page</Link>
        </div>
        <p className="login-client-link">Staff member? Contact your administrator if you need access.</p>
      </section>
    </main>
  );
}
