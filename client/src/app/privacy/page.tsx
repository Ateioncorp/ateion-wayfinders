import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/shared/LegalPage";

export const metadata: Metadata = { title: "Privacy policy" };

// Says what the code does. Change it together with backend/src/jobs/cleanup.ts and the modules.
export default function Page() {
  return (
    <LegalPage title="Privacy policy" updated="20 December 2026">
      <p>
        [Legal name of ATEION] decides how your data is used. This page says what we keep, why, and
        how to get it or delete it.
      </p>
      <h2>What we keep</h2>
      <ul>
        <li>
          <strong>Your account:</strong> email, the name you chose, your password in a form we
          cannot read back, and when you confirmed your age and accepted the terms.
        </li>
        <li>
          <strong>Your library:</strong> what you save, your collections and what you viewed
          recently. Only you can see these. You can clear your history whenever you like.
        </li>
        <li>
          <strong>The waitlist:</strong> your email, the plan you chose and your age confirmation.
        </li>
        <li>
          <strong>Rights reports:</strong> the name, email and message you send.
        </li>
        <li>
          <strong>Searches:</strong> the words searched and how many results there were, without who
          searched. Deleted after 90 days.
        </li>
        <li>
          <strong>Safety:</strong> a scrambled form of your internet address, to stop too many
          attempts. Deleted after about a day.
        </li>
      </ul>
      <h2>What we do not do</h2>
      <p>We do not sell your data, show advertising or use advertising trackers.</p>
      <h2>Cookies</h2>
      <p>
        Two cookies keep you logged in. Your browser also remembers that you logged in here, so the
        page can show the right menu, and where you stopped in each video, so you can carry on.
      </p>
      <h2>Who else is involved</h2>
      <p>
        [Hosting, database and email providers, and the countries they use.] If you choose to log in
        with Google, Google tells us your name, email and account number. When you open a resource,
        you visit another website, and its own policy applies. Video pictures and the video player
        come from YouTube, so YouTube receives your internet address when a page shows them.
      </p>
      <h2>Your choices</h2>
      <p>
        On your <Link href="/account">account page</Link> you can change your name, download your
        data and delete your account. Deleting removes your library, collections, history and
        waitlist entry, and replaces your name and email. An empty record stays so that our logs
        remain correct.
      </p>
      <h2>Questions and complaints</h2>
      <p>[Name and email of the grievance officer.]</p>
    </LegalPage>
  );
}
