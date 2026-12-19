"use client";

import { ArrowDown, ArrowRight, Search } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useWorld } from "../hooks/useWorld";
import { QUESTIONS } from "../questions";
import { ACTS, type ActId } from "../world/timeline";
import styles from "./StorySection.module.css";

const heading = "text-[2.5rem] leading-[1.04] sm:text-6xl xl:text-7xl";
const body = "mt-5 max-w-lg text-lg leading-relaxed font-medium sm:text-xl";

/**
 * The opening story. Scrolling walks a traveller from a question to a sky full of finds; the reader
 * chooses the question, closes the tabs and adds the stars. The canvas is a picture of the text.
 */
export function StorySection() {
  const {
    section,
    canvas,
    act: current,
    openTabs,
    ownStars,
    goTo,
    closeAllTabs,
    reopenTabs,
    pointerEvents,
  } = useWorld();
  const [choice, setChoice] = useState<number>();
  const question = QUESTIONS[choice ?? 0]!;

  const act = (id: ActId, children: ReactNode) => (
    <div
      data-act={id}
      data-tone={ACTS.find((item) => item.id === id)!.tone}
      // Text off screen can still be reached by keyboard: go to where it can be seen.
      onFocus={() => current !== id && goTo(id)}
      className={styles.act}
    >
      {children}
    </div>
  );

  return (
    <section ref={section} aria-label="How Wayfinders works" className={styles.story}>
      <span id="how" className={styles.howAnchor} />
      <div className={styles.stage} {...pointerEvents}>
        <canvas ref={canvas} aria-hidden className={styles.canvas} />
        <div className="pointer-events-none absolute inset-0 mx-auto max-w-[88rem]">
          {act(
            "dawn",
            <>
              <h1 className="text-[2.9rem] leading-none sm:text-7xl xl:text-[5.5rem]">
                The world is full of things worth discovering.
              </h1>
              <p className={body}>
                Your gateway to the web&apos;s best learning, handpicked by people, not algorithms.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Button onClick={() => goTo("question")}>
                  Walk with us
                  <ArrowDown aria-hidden className={cn("size-4.5", styles.nudge)} />
                </Button>
                <Link
                  href="/register"
                  className={cn(buttonVariants({ variant: "outline" }), "bg-card/70")}
                >
                  Create a free account
                </Link>
              </div>
            </>,
          )}
          {act(
            "question",
            <>
              <h2 className={heading}>It starts with a question. Pick yours.</h2>
              <ul className="mt-7 flex max-w-xl flex-col items-start gap-2.5">
                {QUESTIONS.map(({ ask }, index) => (
                  <li key={ask}>
                    <button
                      type="button"
                      aria-pressed={choice === index}
                      onClick={() => setChoice(index)}
                      className="min-h-12 cursor-pointer rounded-md border-2 border-foreground/70 bg-card/85 px-4 text-left text-lg font-semibold transition duration-200 hover:translate-x-2 hover:bg-card aria-pressed:translate-x-3 aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-card"
                    >
                      {ask}
                    </button>
                  </li>
                ))}
              </ul>
              <p role="status" className="mt-4 min-h-7 text-lg font-semibold">
                {choice !== undefined && "Good one. Bring it with you."}
              </p>
            </>,
          )}
          {act(
            "storm",
            <>
              <h2 className={heading}>You search for one topic. Twenty tabs open.</h2>
              <p className="mt-6 flex max-w-md items-center gap-3 rounded-md bg-card px-4 py-3 text-lg font-medium text-foreground">
                <Search aria-hidden className="size-5 shrink-0 text-muted-foreground" />
                {question.ask}
              </p>
              <p className={body}>
                Ads, clickbait, and the good one buried somewhere below. Push them around, and tap
                one to close it.
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
                <p role="status" className="font-display text-2xl tabular-nums">
                  {openTabs === 0
                    ? "All closed. Breathe out."
                    : `${openTabs} ${openTabs === 1 ? "tab" : "tabs"} open`}
                </p>
                {openTabs === 0 ? (
                  <Button variant="premium" size="sm" onClick={reopenTabs}>
                    Open them again
                  </Button>
                ) : (
                  <Button variant="premium" size="sm" onClick={closeAllTabs}>
                    Close every tab
                  </Button>
                )}
              </div>
            </>,
          )}
          {act(
            "route",
            <>
              <h2 className={heading}>A clear path, not a pile of links.</h2>
              <p className={body}>
                Real people pick what is worth your time and put it in order. For your question, it
                could look like this:
              </p>
              <ol className="mt-5 max-w-md space-y-2">
                {question.route.map((step) => (
                  <li
                    key={step}
                    className="rounded-md border-l-4 border-primary bg-card/85 px-4 py-2.5 text-lg font-semibold"
                  >
                    {step}
                  </li>
                ))}
              </ol>
            </>,
          )}
          {act(
            "arch",
            <>
              <h2 className={heading}>This is Wayfinders.</h2>
              <p className={body}>
                A doorway out of the noise, into one calm, organised library of the best learning on
                the internet.
              </p>
            </>,
          )}
          {act(
            "night",
            <>
              <h2 className={heading}>What you find stays with you.</h2>
              <p className={body}>
                On this side, every star is something you found and kept. Tap the sky and add a few.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-4">
                <Link
                  href="/register"
                  className={buttonVariants({ variant: "premium", className: "group" })}
                >
                  Start your map
                  <ArrowRight
                    aria-hidden
                    className="size-4.5 transition-transform duration-200 group-hover:translate-x-1"
                  />
                </Link>
                <p role="status" className="text-lg">
                  {ownStars > 0 && `${ownStars} ${ownStars === 1 ? "star" : "stars"} of your own`}
                </p>
              </div>
            </>,
          )}
        </div>

        <nav aria-label="Story" className={styles.chapters}>
          <ol>
            {ACTS.map(({ id, label }) => (
              <li key={id}>
                <button
                  type="button"
                  aria-current={current === id ? "step" : undefined}
                  onClick={() => goTo(id)}
                >
                  <span>{label}</span>
                </button>
              </li>
            ))}
          </ol>
        </nav>
        <a href="#subjects" className={styles.skip}>
          Skip the story
        </a>
      </div>
    </section>
  );
}
