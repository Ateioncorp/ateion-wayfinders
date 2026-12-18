import { useState } from "react";
import { formats, levels } from "./Browse";
import { Feedback, useAction, useData, type Category, type Card } from "./shared";
import { header, parseCsv } from "./csv";
const base = "/admin/catalogue";
type Entry = Card & {
  summary: string;
  externalUrl: string;
  rightsNotes: string;
  curationScore: string | null;
  details?: { minutes?: number; prerequisites?: string };
  resourceCategories: { category: Category }[];
};
export function Admin() {
  const rows = useData<Entry[]>(base),
    cats = useData<Category[]>("/catalogue/categories"),
    change = useAction();
  const [entry, edit] = useState<Entry>(),
    [cat, setCat] = useState<Category>();
  const [preview, setPreview] = useState<Record<string, string>[]>([]),
    [issue, setIssue] = useState("");
  if (!rows.data || !cats.data)
    return <p>{rows.error?.message || cats.error?.message || "Loading…"}</p>;
  function remove(type: string, id: string) {
    if (confirm("Remove this " + type + " entry?"))
      change.mutate({ path: base + "/" + type + "/" + id, method: "delete" });
  }
  return (
    <>
      <h1>Manage catalogue</h1>
      <Feedback state={change} />
      <h2>Categories</h2>
      <form
        key={cat?.id || "category"}
        onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget,
            f = new FormData(form);
          change.mutate(
            {
              path: base + "/categories",
              data: {
                name: f.get("name"),
                parentId: f.get("parentId") || null,
                id: cat?.id,
                isLive: f.has("live"),
              },
            },
            {
              onSuccess: () => {
                setCat(undefined);
                form.reset();
              },
            },
          );
        }}
      >
        <input name="name" defaultValue={cat?.name} placeholder="Name" required />
        <select name="parentId" aria-label="Parent" defaultValue={cat?.parentId || ""}>
          <option value="">Top level</option>
          {cats.data
            .filter((c) => !c.parentId && c.id !== cat?.id)
            .map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
        </select>
        <label>
          <input type="checkbox" name="live" defaultChecked={cat?.isLive ?? true} /> Live
        </label>
        <button disabled={change.isPending}>{cat ? "Update" : "Add"} category</button>
        {cat && (
          <button type="button" onClick={() => setCat(undefined)}>
            Cancel
          </button>
        )}
      </form>
      <details>
        <summary>Edit categories & view CSV slugs</summary>
        {cats.data.map((c) => (
          <p key={c.id} className="row">
            {c.slug}
            <button onClick={() => setCat(c)}>Edit</button>
            <button onClick={() => remove("categories", c.id)}>Delete</button>
          </p>
        ))}
      </details>
      <h2>{entry ? "Edit" : "New"} resource</h2>
      <form
        className="panel"
        key={entry?.id || "new"}
        onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget,
            f = new FormData(form);
          const data = {
            ...Object.fromEntries([...f].filter(([, v]) => v)),
            handpicked: f.has("handpicked"),
            cleared: f.has("cleared"),
          };
          change.mutate(
            {
              path: base + "/resources" + (entry ? "/" + entry.id : ""),
              method: entry ? "patch" : "post",
              data: entry ? data : [data],
            },
            {
              onSuccess: () => {
                edit(undefined);
                form.reset();
              },
            },
          );
        }}
      >
        {(
          ["title", "summary", "sourceName", "externalUrl", "language", "rightsNotes"] as const
        ).map((key) => (
          <input
            key={key}
            name={key}
            required
            type={key === "externalUrl" ? "url" : "text"}
            defaultValue={entry?.[key] ?? (key === "language" ? "en" : "")}
            placeholder={key}
            aria-label={key}
          />
        ))}
        <input
          name="minutes"
          type="number"
          min={1}
          defaultValue={entry?.details?.minutes}
          placeholder="Duration in minutes"
        />
        <input
          name="prerequisites"
          defaultValue={entry?.details?.prerequisites}
          placeholder="Prerequisites"
        />
        <select
          name="category"
          required
          aria-label="Category"
          defaultValue={entry?.resourceCategories[0]?.category.slug}
        >
          {cats.data.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
        {(["format", "difficulty", "accessType"] as const).map((key) => (
          <select name={key} key={key} aria-label={key} defaultValue={entry?.[key]}>
            {(key === "format"
              ? formats
              : key === "difficulty"
                ? levels
                : ["open", "account_required", "paywalled"]
            ).map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        ))}
        <label>
          <input name="handpicked" type="checkbox" defaultChecked={!!entry?.curationScore} />{" "}
          Handpicked
        </label>
        <label>
          <input name="cleared" type="checkbox" required /> I have checked rights for this free
          listing.
        </label>
        <button disabled={change.isPending}>Publish</button>
        {entry && (
          <button type="button" onClick={() => edit(undefined)}>
            Cancel
          </button>
        )}
      </form>
      <details>
        <summary>Published resources ({rows.data.length})</summary>
        {rows.data.map((r) => (
          <p className="row" key={r.id}>
            {r.title}
            <button onClick={() => edit(r)}>Edit</button>
            <button onClick={() => remove("resources", r.id)}>Archive</button>
          </p>
        ))}
      </details>
      <h2>Import free listings</h2>
      <p>One record per line, up to 200 rows and 60 KB. Use category slugs and this header.</p>
      <code>{header}</code>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          change.mutate(
            { path: base + "/resources", data: preview.map((r) => ({ ...r, cleared: true })) },
            { onSuccess: () => setPreview([]) },
          );
        }}
      >
        <input
          type="file"
          accept=".csv"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            setPreview([]);
            setIssue("");
            if (!file) return;
            try {
              if (file.size > 60000) throw Error("Split this file into smaller batches.");
              setPreview(parseCsv(await file.text()));
            } catch (err) {
              setIssue(String(err));
            }
          }}
        />
        {issue}
        {preview.length > 0 && (
          <>
            {preview.map((r, i) => (
              <div key={i} className="panel">
                {Object.values(r).join(" · ")}
              </div>
            ))}
            <label>
              <input type="checkbox" required /> I verified rights for every row.
            </label>
            <button disabled={change.isPending}>Publish {preview.length} listings</button>
          </>
        )}
        <Feedback state={change} />
      </form>
    </>
  );
}
