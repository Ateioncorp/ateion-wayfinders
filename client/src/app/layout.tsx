import type { Metadata } from "next";
import { Gloock, Hanken_Grotesk } from "next/font/google";
import type { ReactNode } from "react";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { AccountNav } from "@/features/auth/components/AccountNav";
import { Providers } from "@/providers/Providers";
import "./globals.css";

const hanken = Hanken_Grotesk({ subsets: ["latin"], variable: "--font-hanken" });
const gloock = Gloock({ subsets: ["latin"], weight: "400", variable: "--font-gloock" });

export const metadata: Metadata = {
  title: { default: "ATEION Wayfinders", template: "%s | ATEION Wayfinders" },
  description: "Your gateway to the web's best learning, handpicked by people, not algorithms.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en-IN"
      className={`${hanken.variable} ${gloock.variable}`}
      data-scroll-behavior="smooth"
    >
      <body className="flex min-h-dvh flex-col font-sans antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-background focus:p-3"
        >
          Skip to content
        </a>
        <Providers>
          <SiteHeader accountNav={<AccountNav />} />
          <main id="main" className="flex-1">
            {children}
          </main>
          <SiteFooter />
        </Providers>
      </body>
    </html>
  );
}
