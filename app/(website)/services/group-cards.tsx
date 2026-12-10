import Image from "next/image";
import Link from "next/link";
import { serviceGroups, type ServiceGroup } from "./catalog";

export function GroupArtwork({ id }: { id: ServiceGroup["id"] }) {
  return (
    <div className={`site-category-${id}`}>
      <div className="site-category-art">
        <Image src={`/brand/service-art/${id}.webp`} width={300} height={300} alt="" unoptimized />
      </div>
    </div>
  );
}

export function GroupCards() {
  return (
    <div className="site-grid">
      {serviceGroups.map(({ id, slug, title, summary }) => (
        <article className="site-card site-category" id={id} key={id}>
          <GroupArtwork id={id} />
          <h3>{title}</h3>
          <p>{summary}</p>
          <Link href={`/services/${slug}`}>Explore {title.toLowerCase()}</Link>
        </article>
      ))}
    </div>
  );
}
