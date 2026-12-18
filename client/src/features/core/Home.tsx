"use client";
import Link from "next/link";
import { Cards, useData, useLibrary, useUser, type Card, type Category } from "./shared";
const sections: [string, string][] = [
  ["Courses & Learning", "/explore?format=course"],
  ["Documentaries & Films", "/explore?format=documentary"],
  ["Books & Audiobooks", "/explore?format=books"],
  ["ATEION Originals", "/originals"],
];
export function Categories() {
  const { data, error } = useData<Category[]>("/catalogue/categories");
  return (
    <>
      <h2>Browse by subject</h2>
      <div className="row">
        {error?.message}
        {data
          ?.filter((c) => !c.parentId)
          .map((c) =>
            c.isLive ? (
              <Link key={c.id} className="outlineButton" href={"/explore?category=" + c.slug}>
                {c.name}
              </Link>
            ) : (
              <span key={c.id}>{c.name} · Coming soon</span>
            ),
          )}
      </div>
    </>
  );
}
export default function Home() {
  const { data: user } = useUser(),
    { data: library } = useLibrary();
  const latest = useData<Card[]>("/catalogue"),
    picks = useData<Card[]>("/catalogue?picked=yes");
  return (
    <div className="wrap">
      <section className="hero">
        <div>
          <small>A curated knowledge & discovery platform</small>
          <h1>
            The world is full
            <br />
            of things worth
            <br />
            discovering<span>.</span>
          </h1>
          <p>
            Courses, documentaries, audiobooks, ideas and experiences — thoughtfully brought
            together in one place.
          </p>
          <div className="row">
            <Link className="pill gold" href="/explore">
              Start Exploring　→
            </Link>
            <Link href="/about">How Wayfinders Works　→</Link>
          </div>
        </div>
        <div
          className="art"
          role="img"
          aria-label="A scientist studies a prism beneath an orbiting planet"
        />
      </section>
      <h2 id="inside">Inside Ateion</h2>
      <p>Selected with intention. Worth your time, by design.</p>
      <div className="tiles">
        {sections.map(([name, url], i) => (
          <Link className={"topic t" + i} key={name} href={url}>
            <div />
            <strong>
              {name}
              <span>→</span>
            </strong>
          </Link>
        ))}
      </div>
      <form action="/explore" className="row">
        <input
          aria-label="Search resources"
          name="q"
          placeholder="What would you like to learn?"
          required
        />
        <button>Search</button>
      </form>
      {user && (
        <>
          <h2>Welcome, {user.displayName}</h2>
          <h3>Continue exploring</h3>
          <Cards
            items={library?.items
              .filter((i) => i.lastViewedAt)
              .slice(0, 4)
              .map((i) => i.resource)}
            empty="Your recent discoveries will appear here."
          />
        </>
      )}
      <Categories />
      <h2>Handpicked</h2>
      {picks.error?.message || <Cards items={picks.data?.slice(0, 4)} />}
      <h2>New additions</h2>
      {latest.error?.message || <Cards items={latest.data?.slice(0, 4)} />}
    </div>
  );
}
