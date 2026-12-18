import Link from "next/link";
import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { apiClient as api } from "@/lib/apiClient";
import {
  Cards,
  Feedback,
  useAction,
  useData,
  useLibrary,
  useUser,
  type Card,
  type Category,
} from "./shared";
export const formats = [
  "article",
  "course",
  "book",
  "audiobook",
  "video",
  "paper",
  "podcast",
  "documentary",
  "tool",
  "other",
];
export const levels = ["all_levels", "beginner", "intermediate", "advanced"];
export function Report({ kind, id }: { kind: string; id?: string }) {
  const submit = useAction();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit.mutate({
          path: "/catalogue/reports",
          data: {
            ...Object.fromEntries(new FormData(e.currentTarget)),
            reportType: kind,
            resourceId: id,
          },
        });
      }}
    >
      {kind === "takedown" && (
        <input name="reporterEmail" required type="email" placeholder="Contact email" />
      )}
      <textarea
        name="message"
        required
        maxLength={3000}
        placeholder={
          kind === "takedown"
            ? "Include the URL, your rights or concern, and the action requested."
            : "Tell us more"
        }
      />
      <button disabled={submit.isPending || submit.isSuccess}>
        {kind === "topic_request"
          ? "Request a topic"
          : kind === "broken_link"
            ? "Report broken link"
            : "Submit complaint"}
      </button>
      <Feedback state={submit} success="Thank you. Your request was recorded." />
    </form>
  );
}
export function Explore() {
  const params = useSearchParams(),
    page = Number(params.get("page") || 1);
  const results = useData<Card[]>("/catalogue?" + params.toString()),
    cats = useData<Category[]>("/catalogue/categories");
  function href(n: number) {
    const search = new URLSearchParams(params);
    search.set("page", String(n));
    return "/explore?" + search;
  }
  return (
    <>
      <h1>Explore</h1>
      <form action="/explore" key={params.toString()} className="row panel">
        <input
          name="q"
          aria-label="Search"
          placeholder="Search by keyword"
          defaultValue={params.get("q") || ""}
        />
        <select name="category" aria-label="Subject" defaultValue={params.get("category") || ""}>
          <option value="">All subjects</option>
          {cats.data
            ?.filter((c) => c.isLive && !c.parentId)
            .map((c) => (
              <optgroup key={c.id} label={c.name}>
                <option value={c.slug}>{c.name}</option>
                {cats.data
                  .filter((s) => s.isLive && s.parentId === c.id)
                  .map((s) => (
                    <option key={s.id} value={s.slug}>
                      {s.name}
                    </option>
                  ))}
              </optgroup>
            ))}
        </select>
        {Object.entries({ format: ["books", ...formats], difficulty: levels }).map(
          ([key, list]) => (
            <select key={key} name={key} aria-label={key} defaultValue={params.get(key) || ""}>
              <option value="">Any {key}</option>
              {list.map((v) => (
                <option key={v} value={v}>
                  {v === "books" ? "Books & audiobooks" : v.replaceAll("_", " ")}
                </option>
              ))}
            </select>
          ),
        )}
        {Object.entries({
          sourceName: "Source",
          language: "Language code (en)",
          minutes: "Max minutes",
        }).map(([name, label]) => (
          <input
            key={name}
            name={name}
            aria-label={label}
            placeholder={label}
            type={name === "minutes" ? "number" : "text"}
            min={1}
            defaultValue={params.get(name) || ""}
          />
        ))}
        <button>Search</button>
        <Link href="/explore">Clear</Link>
      </form>
      {results.error?.message || (
        <Cards
          items={results.data?.slice(0, 20)}
          empty="No matches. Try a broader search or suggest a topic."
        />
      )}
      <div className="row">
        {page > 1 && <Link href={href(page - 1)}>← Previous</Link>}
        {results.data?.length === 21 && <Link href={href(page + 1)}>Next →</Link>}
      </div>
      <h2>Suggest a topic</h2>
      <Report kind="topic_request" />
    </>
  );
}
type Detail = Card & {
  externalUrl?: string;
  summary?: string;
  linkCheckedAt?: string;
  details?: { minutes?: number; prerequisites?: string };
  related: Card[];
};
export function Resource() {
  const id = useSearchParams().get("id"),
    { data: r, error } = useData<Detail>("/catalogue/" + id);
  const { data: user } = useUser(),
    { data: library } = useLibrary(),
    change = useAction();
  const saved = library?.items.some((i) => i.resource.id === id && i.isSaved);
  useEffect(() => {
    if (user && r)
      void api.post("/library/items", { resourceId: r.id, action: "view" }).catch(() => {});
  }, [user, r]);
  if (!r) return <p>{error?.message || "Loading…"}</p>;
  return (
    <>
      <small>
        {r.format} · {r.difficulty.replaceAll("_", " ")} · {r.language}
      </small>
      <h1>{r.title}</h1>
      {r.externalUrl ? (
        <>
          <p>{r.summary}</p>
          <p>
            Prerequisites · {r.details?.prerequisites || "Unspecified"}
            <br />
            Duration · {r.details?.minutes ? r.details.minutes + " minutes" : "Unspecified"}
            <br />
            Last verified ·{" "}
            {r.linkCheckedAt ? new Date(r.linkCheckedAt).toLocaleDateString() : "Pending"}
          </p>
          <a className="pill" href={r.externalUrl} rel="noreferrer">
            {r.accessType === "paywalled"
              ? "Paid access"
              : r.accessType === "account_required"
                ? "Account required"
                : "Open"}{" "}
            at {r.sourceName || "source"} ↗
          </a>
        </>
      ) : (
        <Link className="pill" href="/premium">
          Locked · Explore Premium
        </Link>
      )}
      <p />
      {user ? (
        <div className="row">
          <button
            onClick={() =>
              change.mutate({
                path: "/library/items",
                data: { resourceId: id, action: saved ? "unsave" : "save" },
              })
            }
          >
            {saved ? "Unsave" : "Save to library"}
          </button>
          {library?.collections.map((c) => {
            const has = c.collectionItems.some((i) => i.resource.id === id);
            return (
              <button
                key={c.id}
                onClick={() =>
                  change.mutate({
                    path: "/library/items",
                    data: { resourceId: id, collectionId: c.id, action: has ? "remove" : "add" },
                  })
                }
              >
                {has ? "Remove from " : "Add to "}
                {c.title}
              </button>
            );
          })}
          <Link href="/library">Manage collections</Link>
          <Feedback state={change} />
        </div>
      ) : (
        <p>
          <Link href="/login">Sign in to save</Link>
        </p>
      )}
      <details>
        <summary>Report a broken link</summary>
        <Report kind="broken_link" id={r.id} />
      </details>
      <h2>Related resources</h2>
      <Cards items={r.related} />
    </>
  );
}
