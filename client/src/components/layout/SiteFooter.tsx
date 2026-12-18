import Link from "next/link";
export function SiteFooter() {
  return (
    <footer className="wrap row">
      <strong>✦ ATEION Wayfinders</strong>
      <Link href="/premium">Premium</Link>
      <Link href="/terms">Terms</Link>
      <Link href="/privacy">Privacy</Link>
      <Link href="/takedown">Report a concern</Link>
    </footer>
  );
}
