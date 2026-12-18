"use client";
import Link from "next/link";
import { Search } from "lucide-react";
import { useUser } from "@/features/core/shared";
export function SiteHeader() {
  const { data: user } = useUser();
  return (
    <header className="wrap">
      <Link className="brand" href="/">
        <span>✦</span>ATEION
        <br />
        WAYFINDERS
      </Link>
      <nav>
        <Link href="/#inside">Discover</Link>
        <Link href="/explore">Explore</Link>
        <Link href="/originals">ATEION Originals</Link>
        <Link href="/library">Collections</Link>
        <Link href="/about">About</Link>
      </nav>
      <div className="row">
        <Link aria-label="Search" href="/explore">
          <Search size={17} />
        </Link>
        <Link className="outlineButton" href="/premium">
          Premium
        </Link>
        {user ? (
          <Link className="pill" href="/account">
            Account
          </Link>
        ) : (
          <>
            <Link href="/login">Login</Link>
            <Link className="pill" href="/signup">
              Sign up
            </Link>
          </>
        )}
      </div>
    </header>
  );
}
