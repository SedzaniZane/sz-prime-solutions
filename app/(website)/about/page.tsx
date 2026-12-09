import Link from "next/link";

export const metadata = { title: "About | SZ Prime Solutions", alternates: { canonical: "/about" } };

export default function About() {
  return (
    <article className="site-wrap site-page site-prose">
      <h1>About SZ Prime Solutions</h1>
      <p>SZ Prime Solutions (Pty) Ltd is based in Pretoria. We coordinate services for households, property clients and small businesses.</p>
      <p>Start with an enquiry. We’ll confirm whether we can help at your location and agree the scope and arrangements with you.</p>
      <Link href="/services">Browse our services</Link>
    </article>
  );
}
