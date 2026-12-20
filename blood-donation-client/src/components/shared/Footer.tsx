import Image from "next/image";
import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";

const PLATFORM_LINKS = [
  { label: "Home", href: "/" },
  { label: "Find Donors", href: "/search-donors" },
  { label: "Donation Requests", href: "/donation-requests" },
  { label: "Funding", href: "/funding" },
] as const;

const RESOURCE_LINKS = [
  { label: "About Us", href: "/about" },
  { label: "Eligibility Guide (AI)", href: "/eligibility-guide" },
  { label: "Donor Privacy Policy", href: "/privacy-policy" },
  { label: "Hospital Verification", href: "/hospital-verification" },
] as const;

const SOCIAL_LINKS = [
  { label: "Vena Donor Network on Facebook", href: "#" },
  { label: "Vena Donor Network on X", href: "#" },
  { label: "Vena Donor Network on LinkedIn", href: "#" },
] as const;

/** Small brand marks drawn as inline SVG (lucide no longer ships brand icons). */
function SocialIcon({ index }: { index: number }) {
  if (index === 0) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="size-4">
        <path d="M13.5 21.5v-7.2h2.42l.36-2.8H13.5V9.7c0-.81.23-1.36 1.39-1.36h1.49V5.83c-.26-.03-1.14-.11-2.17-.11-2.15 0-3.62 1.31-3.62 3.72v2.06H8.16v2.8h2.43v7.2h2.91Z" />
      </svg>
    );
  }
  if (index === 1) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        aria-hidden="true"
        className="size-4"
      >
        <path d="M5 5l14 14M19 5L5 19" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="size-4">
      <path d="M6.94 8.5H4.06V20h2.88V8.5ZM5.5 7.13a1.72 1.72 0 1 0 0-3.44 1.72 1.72 0 0 0 0 3.44ZM9.63 20v-6.1c0-1.55.71-2.6 2.23-2.6 1.36 0 2.06.91 2.06 2.6V20h2.88v-6.5c0-3.5-1.87-5.13-4.36-5.13-2.01 0-2.91 1.11-3.41 1.89V8.5H6.15c.04.83 0 11.5 0 11.5h3.48Z" />
    </svg>
  );
}

function FooterLinkColumn({
  title,
  links,
}: {
  title: string;
  links: readonly { label: string; href: string }[];
}) {
  return (
    <nav aria-label={title}>
      <h2 className="text-xs font-semibold tracking-widest text-muted-foreground uppercase dark:text-slate-400">
        {title}
      </h2>
      <ul className="mt-4 space-y-3">
        {links.map((link) => (
          <li key={link.label}>
            <Link
              href={link.href}
              className="text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none dark:text-slate-300 dark:hover:text-white dark:focus-visible:ring-white/70"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export default function FooterPage() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-border bg-slate-100 text-foreground dark:border-white/10 dark:bg-[#0a1930] dark:text-white">
      <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1.3fr] lg:gap-8">
          <div>
            <Link
              href="/"
              aria-label="Vena Donor Network — home"
              className="inline-flex items-center gap-3 rounded-lg focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none dark:focus-visible:ring-white/70"
            >
              {/* Show only the icon portion of the horizontal logo lockup. */}
              <span className="relative block size-10 shrink-0 overflow-hidden rounded-[10px] ring-1 ring-border dark:ring-white/15">
                <Image
                  src="/images/web-site-logo.png.png"
                  alt=""
                  width={313}
                  height={104}
                  className="absolute top-0 left-0 h-10 w-auto max-w-none"
                />
              </span>
              <span className="text-lg font-bold tracking-tight">Vena</span>
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-6 text-muted-foreground dark:text-slate-300/90">
              Connecting verified blood donors, hospitals, volunteers, and
              clinical coordinators with clarity and care.
            </p>
            <div className="mt-5 flex items-center gap-3">
              {SOCIAL_LINKS.map((social, index) => (
                <a
                  key={social.label}
                  href={social.href}
                  aria-label={social.label}
                  className="flex size-9 items-center justify-center rounded-full bg-foreground/10 text-muted-foreground transition-colors hover:bg-foreground/15 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none dark:bg-white/10 dark:text-slate-200 dark:hover:bg-white/20 dark:hover:text-white dark:focus-visible:ring-white/70"
                >
                  <SocialIcon index={index} />
                </a>
              ))}
            </div>
          </div>

          <FooterLinkColumn title="Platform" links={PLATFORM_LINKS} />
          <FooterLinkColumn title="Resources" links={RESOURCE_LINKS} />

          <div>
            <h2 className="text-xs font-semibold tracking-widest text-muted-foreground uppercase dark:text-slate-400">
              Contact
            </h2>
            <ul className="mt-4 space-y-3 text-sm text-muted-foreground dark:text-slate-300">
              <li>
                <a
                  href="mailto:care@venanetwork.org"
                  className="inline-flex items-center gap-2.5 rounded-sm transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none dark:hover:text-white dark:focus-visible:ring-white/70"
                >
                  <Mail aria-hidden="true" className="size-4 shrink-0" />
                  care@venanetwork.org
                </a>
              </li>
              <li>
                <a
                  href="tel:+8801700000000"
                  className="inline-flex items-center gap-2.5 rounded-sm transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none dark:hover:text-white dark:focus-visible:ring-white/70"
                >
                  <Phone aria-hidden="true" className="size-4 shrink-0" />
                  +880&nbsp;&nbsp;1700-000000
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <MapPin aria-hidden="true" className="size-4 shrink-0" />
                Dhanmondi, Dhaka 1209
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-border pt-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between dark:border-white/10 dark:text-slate-400">
          <p>© {year} Vena Donor Network. All rights reserved.</p>
          <p>Built for safe, transparent community healthcare.</p>
        </div>
      </div>
    </footer>
  );
}
