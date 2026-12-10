import Link from "next/link";

export default function Breadcrumbs({ items = [], current }: {
  items?: { href: string; label: string }[];
  current: string;
}) {
  return (
    <nav className="site-breadcrumbs" aria-label="Breadcrumb">
      <ol>
        {[{ href: "/", label: "Home" }, ...items].map(({ href, label }) => (
          <li key={href}><Link href={href}>{label}</Link></li>
        ))}
        <li aria-current="page">{current}</li>
      </ol>
    </nav>
  );
}
