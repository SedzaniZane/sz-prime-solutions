import Image from "next/image";
import Link from "next/link";
import Breadcrumbs from "../breadcrumbs";

export const metadata = {
  title: "About | SZ Prime Solutions",
  description: "Meet the Pretoria-based company behind our connected home, property and business services.",
  alternates: { canonical: "/about" },
};

export default function About() {
  return (
    <article className="site-wrap site-page site-prose">
      <Breadcrumbs current="About" />
      <div className="site-section-intro">
        <div>
          <h1>About SZ Prime Solutions</h1>
          <p className="site-lead">We help people in Pretoria find and coordinate practical services for the places they live and work.</p>
        </div>
        <div className="site-about-art">
          <Image src="/brand/service-art/services-overview.webp" width={620} height={480} alt="" unoptimized />
        </div>
      </div>
      <section className="site-section" aria-labelledby="our-story">
        <h2 id="our-story">Our story</h2>
        <p>A move can start with finding a place to live and end with arranging transport, cleaning and help settling in. SZ Prime Solutions (Pty) Ltd was built around the idea that these services should be easier to organise together.</p>
        <p>We bring specialised services under one company. Households can start with their most immediate need, while landlords, property managers and small businesses can enquire about ongoing support. Where a service involves an external provider, we can help coordinate the introduction and clarify the next steps.</p>
      </section>
      <section className="site-grid" aria-label="Mission and vision">
        <div className="site-card">
          <h2>Our mission</h2>
          <p>To coordinate reliable service solutions through a connected group of specialised units that deliver convenience, quality, and long-term value under one parent company.</p>
        </div>
        <div className="site-card">
          <h2>Our vision</h2>
          <p>To build a trusted, structured, and scalable service ecosystem that simplifies living, moving, property support, and service access for modern customers.</p>
        </div>
      </section>
      <div className="site-actions">
        <Link href="/services" className="site-button">Browse our services</Link>
        <Link href="/contact">Contact us</Link>
      </div>
    </article>
  );
}
