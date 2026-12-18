"use client";
import Link from "next/link";
import { Account, Auth } from "./Account";
import { Explore, Resource, Report } from "./Browse";
import { Admin } from "./Admin";
import { Cards, Feedback, useAction, useData, useLibrary, useUser } from "./shared";

function Library() {
  const { data, error } = useLibrary(),
    change = useAction();
  if (!data) return <p>{error?.message || "Loading…"}</p>;
  function editor(id?: string, title?: string) {
    return (
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget;
          change.mutate(
            { path: "/library/collections", data: { id, title: new FormData(form).get("title") } },
            { onSuccess: () => form.reset() },
          );
        }}
      >
        <input
          name="title"
          aria-label="Collection title"
          placeholder="Collection title"
          defaultValue={title}
          required
          maxLength={200}
        />
        <button>{id ? "Rename" : "Create collection"}</button>
        {id && (
          <button
            type="button"
            onClick={() => {
              if (confirm("Delete this collection? Saved resources will remain."))
                change.mutate({ method: "delete", path: "/library/collections/" + id });
            }}
          >
            Delete
          </button>
        )}
      </form>
    );
  }
  return (
    <>
      <h1>My library</h1>
      <h2>Saved</h2>
      <Cards items={data.items.filter((i) => i.isSaved).map((i) => i.resource)} />
      <h2>Collections</h2>
      <p>Open a resource to add it to a collection or remove it.</p>
      {editor()}
      <Feedback state={change} />
      {data.collections.map((c) => (
        <section key={c.id}>
          <h3>{c.title}</h3>
          <details>
            <summary>Edit collection</summary>
            {editor(c.id, c.title)}
          </details>
          <Cards items={c.collectionItems.map((i) => i.resource)} />
        </section>
      ))}
      <h2>Recently viewed</h2>
      <Cards items={data.items.filter((i) => i.lastViewedAt).map((i) => i.resource)} />
    </>
  );
}
function Premium() {
  const { data, error } =
    useData<{ id: string; name: string; pricePaise: number; currency: string }[]>(
      "/catalogue/plans",
    );
  const { data: user } = useUser(),
    library = useLibrary(),
    change = useAction();
  return (
    <>
      <h1>Wayfinders Premium</h1>
      <p>
        Search, courses and your personal library stay free. Premium will add extended editions,
        audiobooks, research papers and documentaries.
      </p>
      <strong>Waitlist only · No payment, no automatic enrolment.</strong>
      <div className="tiles">
        {data?.map((p) => (
          <article className="panel" key={p.id}>
            <h3>{p.name}</h3>
            {new Intl.NumberFormat("en-IN", { style: "currency", currency: p.currency }).format(
              p.pricePaise / 100,
            )}
          </article>
        ))}
      </div>
      {error?.message ||
        library.error?.message ||
        (!user ? (
          <p>
            <Link href="/login">Sign in to join the waitlist</Link>
          </p>
        ) : library.data?.waitlist ? (
          <>
            <p>
              You’re on the Premium waitlist.{" "}
              {data?.find((p) => p.id === library.data?.waitlist?.planId)?.name}
            </p>
            <button onClick={() => change.mutate({ path: "/library/waitlist", method: "delete" })}>
              Leave the waitlist
            </button>
          </>
        ) : data?.length ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const form = new FormData(e.currentTarget);
              change.mutate({
                path: "/library/waitlist",
                data: { planId: form.get("planId"), adultDeclared: form.has("adult") },
              });
            }}
          >
            <select aria-label="Plan" name="planId">
              {data.map((p) => (
                <option value={p.id} key={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <label>
              <input type="checkbox" name="adult" required /> I’m 18 or older and want email updates
              about Premium access.
            </label>
            <button disabled={change.isPending}>Join the waitlist</button>
          </form>
        ) : (
          <p>Plans are not available yet.</p>
        ))}
      <Feedback state={change} success="Waitlist updated." />
    </>
  );
}
function Content({ page }: { page: string }) {
  const user = useUser();
  if (["account", "library", "admin"].includes(page) && !user.data)
    return (
      <p>
        {user.isPending
          ? "Loading…"
          : user.error?.message || <Link href="/login">Sign in to continue</Link>}
      </p>
    );
  switch (page) {
    case "account":
      return <Account />;
    case "library":
      return <Library />;
    case "admin":
      return <Admin />;
    case "premium":
      return <Premium />;
    case "explore":
      return <Explore />;
    case "resource":
      return <Resource />;
    case "takedown":
      return (
        <>
          <h1>Complaints & takedowns</h1>
          <Report kind="takedown" />
        </>
      );
    case "about":
      return (
        <>
          <h1>How Wayfinders works</h1>
          <p>
            Our editors select learning material across subjects.{" "}
            <Link href="/explore">Find a resource</Link>, check the access details and follow the
            link to its publisher. Sign in to save discoveries and organise them into collections.
          </p>
        </>
      );
    case "originals":
      return (
        <>
          <h1>ATEION Originals</h1>
          <p>
            Our first original works are coming soon.{" "}
            <Link href="/explore">Explore the library</Link>
          </p>
        </>
      );
    case "privacy":
      return (
        <>
          <h1>Privacy</h1>
          <p>
            We use your name and email to manage your account, cookies to keep you signed in, and
            saved items, collections and recent views to run your library. We record your adult
            declaration and terms acceptance. We use report details to review complaints and
            waitlist details to contact interested adults.
          </p>
          <p>
            External publishers have their own privacy practices. You can leave the waitlist on the
            Premium page or request data or deletion from your <Link href="/account">account</Link>.
          </p>
        </>
      );
    case "terms":
      return (
        <>
          <h1>Terms of use</h1>
          <p>
            Individual accounts are for adults aged 18 and over. Keep your sign-in details private.
            Respect creator rights and source terms. Links do not grant permission to copy or
            redistribute material. Publishers control availability and may require payment or
            registration.
          </p>
          <p>
            Joining the Premium waitlist is free and does not guarantee access.{" "}
            <Link href="/takedown">Report a rights concern</Link>.
          </p>
        </>
      );
    default:
      return <Auth page={page} />;
  }
}
export function Section({ page }: { page: string }) {
  return (
    <div className="wrap page">
      <Content key={page} page={page} />
    </div>
  );
}
