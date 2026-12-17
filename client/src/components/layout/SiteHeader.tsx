import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="border-b">
      <div className="mx-auto flex h-16 max-w-6xl items-center px-4">
        {/* Text stands in until the SVG logo arrives. Navigation links are added with their pages. */}
        <Link href="/" className="text-lg font-semibold tracking-tight text-primary">
          ATEION Wayfinders
        </Link>
      </div>
    </header>
  );
}
