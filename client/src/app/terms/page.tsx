import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/shared/LegalPage";

export const metadata: Metadata = { title: "Terms of use" };

export default function Page() {
  return (
    <LegalPage title="Terms of use" updated="20 December 2026">
      <p>
        ATEION Wayfinders is run by [legal name and registered address of ATEION]. By creating an
        account you accept these terms.
      </p>
      <h2>Who can have an account</h2>
      <p>You must be 18 or older. Give a real email address and keep your password to yourself.</p>
      <h2>What we do</h2>
      <p>
        People choose learning resources and link to them. Most of them live on other websites. We
        do not own or host those, and we cannot promise that they stay online, stay free or are
        correct. Their own terms apply when you visit them.
      </p>
      <h2>What you may not do</h2>
      <ul>
        <li>Copy the library in bulk or with automated tools.</li>
        <li>Try to open content, accounts or admin tools that are not yours.</li>
        <li>Send false reports, or use the service to break the law.</li>
      </ul>
      <h2>Premium</h2>
      <p>
        Premium is not open. The waitlist is free and does not commit you to buy. Payment, renewal
        and refund terms will be added here before anyone can pay.
      </p>
      <h2>Rights in the material</h2>
      <p>
        Every work belongs to its creator. If you own something shown here and object,{" "}
        <Link href="/takedown">tell us</Link>.
      </p>
      <h2>Ending</h2>
      <p>
        You can delete your account at any time on your <Link href="/account">account page</Link>.
        We may suspend an account that breaks these terms.
      </p>
      <h2>Law and contact</h2>
      <p>
        [Governing law and courts.] [Limits of liability, from the lawyer.] Write to [contact
        email].
      </p>
    </LegalPage>
  );
}
