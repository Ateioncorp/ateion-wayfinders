"use client";

import Link from "next/link";
import { useState } from "react";
import { StateMessage } from "@/components/shared/StateMessage";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useCategories } from "../hooks/useCategories";
import { openingQuestion } from "../openingQuestions";
import { RING_SIZES, placePlanets, rotationTo } from "../orrery";
import type { Category } from "../types";
import styles from "./SubjectMap.module.css";

const PLANET_COLOURS = ["bg-art-clay", "bg-art-gold", "bg-art-sage", "bg-art-sand"];

/** Subjects on a hand-turned model of the planets. Choosing one turns its ring to the question. */
export function SubjectMap() {
  const { data, isPending, isError, refetch } = useCategories();

  if (isPending) {
    return (
      <div role="status" className="grid gap-10 lg:grid-cols-2">
        <span className="sr-only">Loading subjects</span>
        <Skeleton className="h-40 bg-night-muted/20" />
        <Skeleton className="mx-auto aspect-square w-full max-w-md rounded-full bg-night-muted/20" />
      </div>
    );
  }
  if (isError) {
    return (
      <StateMessage
        isError
        title="The subjects did not load"
        action={<Button onClick={() => void refetch()}>Load them again</Button>}
      />
    );
  }
  if (data.length === 0) return <StateMessage title="Subjects will appear here soon" />;
  return <Orrery subjects={data} />;
}

function Orrery({ subjects }: { subjects: Category[] }) {
  const planets = placePlanets(subjects.length);
  const [selected, setSelected] = useState(0);
  const [rotations, setRotations] = useState<number[]>(() =>
    RING_SIZES.map((_, ring) => (planets[0]?.ring === ring ? rotationTo(planets[0].angle, 0) : 0)),
  );
  const subject = subjects[selected] ?? subjects[0]!;
  const question = subject.description ?? openingQuestion(subject.slug);

  const choose = (index: number) => {
    const { ring, angle } = planets[index]!;
    setSelected(index);
    setRotations((all) => all.map((now, r) => (r === ring ? rotationTo(angle, now) : now)));
  };

  return (
    <div className="grid items-center gap-x-12 gap-y-10 lg:grid-cols-[1fr_1.15fr]">
      <div>
        <div aria-live="polite" className="min-h-60 sm:min-h-72">
          <p className="text-xl font-semibold text-premium">
            {subject.name}
            {!subject.isLive && " (coming soon)"}
          </p>
          <p
            key={subject.id}
            className="mt-2 max-w-xl font-display text-3xl leading-tight text-balance motion-safe:animate-[settle_500ms_ease-out] sm:text-5xl"
          >
            {question ?? "Where would you like to begin?"}
          </p>
          <Link
            href={`/explore?category=${subject.slug}`}
            className={buttonVariants({ variant: "premium", className: "mt-6 max-w-full" })}
          >
            <span className="truncate">Explore {subject.name}</span>
          </Link>
        </div>
        <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-1">
          {subjects.map(({ id, name }, index) => (
            <li key={id}>
              <button
                type="button"
                aria-pressed={index === selected}
                onClick={() => choose(index)}
                className="min-h-8 cursor-pointer rounded-sm text-left text-night-muted underline decoration-transparent decoration-2 underline-offset-4 transition-colors hover:text-night-foreground focus-visible:outline-premium aria-pressed:text-night-foreground aria-pressed:decoration-premium"
              >
                {name}
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* The list above does the same job for keyboards and screen readers. */}
      <div
        aria-hidden
        // --p comes from the ScrollProgress around the section: the rings open as it arrives.
        className={cn("relative mx-auto aspect-square w-full max-w-[44rem]", styles.map)}
      >
        <div className="absolute inset-0 m-auto size-[13%] rounded-full bg-premium shadow-[0_0_60px_10px_rgb(237_176_87/0.35)]" />
        {RING_SIZES.map((size, ring) => (
          <div
            key={size}
            className="pointer-events-none absolute inset-0 m-auto rounded-full border border-dashed border-night-muted/50 transition-transform duration-1000 ease-[cubic-bezier(0.3,0,0.15,1)]"
            style={{
              width: `${size * 100}%`,
              height: `${size * 100}%`,
              transform: `rotate(${rotations[ring]}deg)`,
            }}
          >
            {planets.map((planet, index) => {
              if (planet.ring !== ring) return null;
              const radians = (planet.angle * Math.PI) / 180;
              return (
                <button
                  key={subjects[index]!.id}
                  type="button"
                  tabIndex={-1}
                  title={subjects[index]!.name}
                  onClick={() => choose(index)}
                  className="group pointer-events-auto absolute grid size-10 -translate-1/2 cursor-pointer place-items-center rounded-full"
                  // Rounded so that server and browser write the same text.
                  style={{
                    left: `${(50 + 50 * Math.cos(radians)).toFixed(3)}%`,
                    top: `${(50 + 50 * Math.sin(radians)).toFixed(3)}%`,
                  }}
                >
                  <span
                    className={cn(
                      "size-5 rounded-full sm:size-7 ring-offset-4 ring-offset-night transition-[scale,box-shadow] duration-500 group-hover:scale-125",
                      PLANET_COLOURS[index % PLANET_COLOURS.length],
                      index === selected && "scale-150 ring-1 ring-premium",
                    )}
                  />
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
