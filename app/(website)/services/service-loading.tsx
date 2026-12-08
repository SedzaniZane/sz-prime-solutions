import { getService, type ServiceSlug } from "./catalog";
import "./service-loading.css";

const scenes: Record<ServiceSlug, React.ReactNode> = {
  relocations: (
    <g className="service-truck">
      <rect x="62" y="31" width="68" height="43" rx="5" fill="var(--loader-teal)" />
      <rect x="66" y="41" width="26" height="29" rx="2" fill="var(--loader-ink)" />
      <rect className="service-parcel" x="29" y="52" width="18" height="18" rx="3" fill="var(--loader-gold)" />
      <path d="M130 46h19l15 15v13h-34z" fill="var(--loader-gold)" />
      <path d="M135 50h12l9 10h-21z" fill="var(--loader-light)" />
      <circle cx="82" cy="75" r="8" fill="var(--loader-ink)" />
      <circle cx="148" cy="75" r="8" fill="var(--loader-ink)" />
      <circle cx="82" cy="75" r="3" fill="var(--loader-light)" />
      <circle cx="148" cy="75" r="3" fill="var(--loader-light)" />
    </g>
  ),
  cleaning: (
    <>
      <rect x="42" y="66" width="105" height="15" rx="6" fill="var(--loader-light)" />
      <g className="service-wipe">
        <rect x="58" y="51" width="43" height="19" rx="6" fill="var(--loader-gold)" />
        <path d="M59 63h41v5H59z" fill="var(--loader-teal)" />
        <path d="M117 27v18m-9-9h18m11 9v12m-6-6h12" stroke="var(--loader-teal)" strokeWidth="3" strokeLinecap="round" />
      </g>
    </>
  ),
  accommodation: (
    <>
      <path d="M42 48 79 20l37 28v33H42z" fill="var(--loader-teal)" />
      <rect x="70" y="58" width="16" height="23" rx="2" fill="var(--loader-light)" />
      <g className="service-placement" stroke="var(--loader-gold)" strokeWidth="5">
        <circle cx="144" cy="52" r="10" fill="none" />
        <path d="M134 53h-28m9 0v7m-7-7v5" fill="none" strokeLinecap="round" />
      </g>
    </>
  ),
  facilities: (
    <>
      <rect x="47" y="24" width="69" height="56" rx="5" fill="var(--loader-teal)" />
      <path className="service-highlight" d="M58 36h11v10H58zm18 0h11v10H76zm18 0h11v10H94zM58 53h11v10H58zm18 0h11v10H76zm18 0h11v10H94z" fill="var(--loader-gold)" />
      <circle cx="130" cy="66" r="18" fill="var(--loader-light)" />
      <path className="service-trace" pathLength="1" d="m122 66 5 5 11-11" fill="none" stroke="var(--loader-ink)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  "plug-connect": (
    <>
      <g className="service-placement">
        <path d="M43 45h39v25H43z" fill="var(--loader-teal)" />
        <path d="M82 51h10m-10 13h10" stroke="var(--loader-teal)" strokeWidth="4" strokeLinecap="round" />
        <path d="M43 57H31" stroke="var(--loader-teal)" strokeWidth="4" />
      </g>
      <rect x="104" y="42" width="33" height="32" rx="5" fill="var(--loader-gold)" />
      <path d="M136 57h17" stroke="var(--loader-gold)" strokeWidth="4" />
    </>
  ),
  "tech-hub": (
    <>
      <rect x="43" y="25" width="96" height="53" rx="6" fill="var(--loader-teal)" />
      <path d="M43 38h96" stroke="var(--loader-light)" strokeWidth="2" />
      <circle cx="52" cy="32" r="2" fill="var(--loader-light)" />
      <path d="m77 47-10 9 10 9m28-18 10 9-10 9" stroke="var(--loader-gold)" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path className="service-highlight" d="m95 46-8 20" stroke="var(--loader-light)" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  "business-support": (
    <>
      <rect x="52" y="23" width="78" height="58" rx="5" fill="var(--loader-teal)" />
      <path d="M65 69h52" stroke="var(--loader-light)" strokeWidth="2" />
      <path className="service-bars" d="M70 58h9v11h-9zm16-10h9v21h-9zm16-12h9v33h-9z" fill="var(--loader-gold)" />
    </>
  ),
};

export default function ServiceLoading({ slug }: { slug: ServiceSlug }) {
  return (
    <div className="site-wrap site-page service-loading" role="status">
      <svg width="184" height="104" viewBox="0 0 184 104" aria-hidden="true">
        <title>{getService(slug).name} loading illustration</title>
        <rect x="0" y="0" width="184" height="104" rx="20" fill="var(--loader-light)" />
        <path d="M20 84h144" stroke="var(--loader-line)" strokeWidth="2" strokeLinecap="round" />
        {scenes[slug]}
      </svg>
      <p>Loading {getService(slug).name}…</p>
    </div>
  );
}
