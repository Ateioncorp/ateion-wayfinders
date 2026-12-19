import Link from "next/link";
import type { ReactNode } from "react";
import { CompassMark } from "@/components/illustrations/CompassMark";
import { MobileMenu } from "./MobileMenu";
import { NAV_LINKS } from "./navLinks";

/** accountNav is passed in, so the layout does not depend on the auth feature. */
export function SiteHeader({ accountNav }: { accountNav: ReactNode }) {
  return (
    <header className="sticky top-0 z-30 border-b bg-background text-foreground">
      <div className="mx-auto flex h-16 max-w-[88rem] items-center justify-between gap-4 px-4 sm:px-6 lg:h-20 lg:px-12">
        <Link href="/" className="flex items-center gap-2.5" aria-label="ATEION Wayfinders, home">
          <CompassMark className="size-10 lg:size-12" />
          <span className="leading-none">
            <span className="block font-display text-lg tracking-wide lg:text-xl">ATEION</span>
            <span className="block text-sm font-medium">Wayfinders</span>
          </span>
        </Link>
        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex gap-7 whitespace-nowrap">
            {NAV_LINKS.map(({ href, label }) => (
              <li key={href}>
                <Link
                  href={href}
                  className="bg-[linear-gradient(var(--art-clay),var(--art-clay))] bg-[length:0_2px] bg-[0_100%] bg-no-repeat py-1 font-medium transition-[background-size] duration-300 hover:bg-[length:100%_2px]"
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-1 sm:gap-2">
          {accountNav}
          <MobileMenu />
        </div>
      </div>
    </header>
  );
}
