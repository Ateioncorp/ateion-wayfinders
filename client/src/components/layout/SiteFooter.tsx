import Link from "next/link";
import { FOOTER_LINKS } from "./navLinks";

export function SiteFooter() {
  return (
    <footer className="bg-night text-night-foreground">
      <div className="mx-auto flex max-w-[88rem] flex-col gap-6 px-4 py-12 sm:px-6 lg:px-12 md:flex-row md:items-center md:justify-between">
        <p className="font-display text-3xl">Stop searching. Start discovering.</p>
        <nav aria-label="Footer">
          <ul className="flex flex-wrap gap-x-6 gap-y-3">
            {FOOTER_LINKS.map(({ href, label }) => (
              <li key={href}>
                <Link
                  href={href}
                  className="text-night-muted underline-offset-4 hover:text-night-foreground hover:underline"
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
