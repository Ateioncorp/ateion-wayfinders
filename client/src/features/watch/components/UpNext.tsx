import Link from "next/link";
import { Thumbnail } from "@/features/resources/components/Thumbnail";
import { formatName } from "@/features/resources/labels";
import type { ResourceCard } from "@/features/resources/types";

/** The column of other videos beside the player. */
export function UpNext({ items }: { items: ResourceCard[] }) {
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="up-next">
      <h2 id="up-next" className="text-xl">
        More to watch
      </h2>
      <ul className="mt-3 space-y-3">
        {items.map((item) => (
          <li key={item.id} className="group relative flex gap-3">
            <Thumbnail resource={item} className="w-40 shrink-0 self-start rounded-lg" />
            <div className="min-w-0">
              <h3 className="line-clamp-2 font-sans text-[0.9375rem] leading-snug font-semibold">
                <Link
                  href={`/resources/${item.slug}`}
                  className="underline-offset-4 group-hover:underline after:absolute after:inset-0"
                >
                  {item.title}
                </Link>
              </h3>
              <p className="mt-1 truncate text-sm text-muted-foreground">
                {item.sourceName ?? item.creators[0] ?? formatName(item.format)}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
