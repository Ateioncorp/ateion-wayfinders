"use client";

import { ArrowDown, ArrowRight, BookPlus, Clock, Search, X } from "lucide-react";
import Link from "next/link";
import { Fragment, useState, type CSSProperties, type ReactNode } from "react";
import { SHELF_SLOTS, StudyScene } from "@/components/illustrations/StudyScene";
import { at } from "@/components/illustrations/study/clockTime";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useStory } from "../hooks/useStory";
import { QUESTIONS } from "../questions";
import { splitMarked } from "../story/marked";
import { TABS } from "../story/tabs";
import { ACTS, type ActId } from "../story/timeline";
import styles from "./StorySection.module.css";

const heading = "text-[2.2rem] leading-[1.04] sm:text-5xl xl:text-[4.1rem]";
const body = "max-w-lg text-lg leading-relaxed font-medium sm:text-xl";
/** Books already on the shelf when the story reaches the evening. */
const KEPT = 3;
/** The wall clock agrees with the time in each act's label; elsewhere it shows the reader's time. */
const TIMES: Partial<Record<ActId, number>> = {
  question: at(16),
  storm: at(18),
  path: at(19),
  wayfinders: at(19, 30),
  library: at(21),
};
/** The middle of the floating screen, where the tabs burst from: % of the scene. */
const SCREEN = { x: 78, y: 35 };

/**
 * A heading whose words arrive one by one. Words between *stars* get a highlighter stroke.
 * Screen readers hear the sentence as normal: the spans only add motion.
 */
function Reveal({
  text,
  as: Tag = "h2",
  className,
}: {
  text: string;
  as?: "h1" | "h2";
  className?: string;
}) {
  return (
    <Tag className={cn(styles.reveal, className)}>
      {splitMarked(text).map(({ word, marked }, index) => (
        <Fragment key={index}>
          <span className={styles.word} style={{ "--i": index } as CSSProperties}>
            <span className={marked ? styles.mark : undefined}>{word}</span>
          </span>{" "}
        </Fragment>
      ))}
    </Tag>
  );
}

const Kicker = ({ children }: { children: ReactNode }) => (
  <p className={styles.kicker}>
    <span className={styles.time}>
      <Clock aria-hidden className={cn("size-4", styles.tick)} />
      {children}
    </span>
  </p>
);

/**
 * The opening story: one evening of a learner's life, from a question to a shelf of finds. The
 * reader picks the question, closes the tabs and keeps the books. The picture mirrors the words.
 */
export function StorySection() {
  const { section, act: current, goTo } = useStory();
  const [choice, setChoice] = useState<number>();
  const [closed, setClosed] = useState<ReadonlySet<number>>(new Set());
  const [own, setOwn] = useState(0);
  const question = QUESTIONS[choice ?? 0]!;
  const openTabs = TABS.length - closed.size;
  const shelf: Partial<Record<ActId, number>> = { library: KEPT + own };

  const act = (id: ActId, children: ReactNode) => (
    <div
      data-act={id}
      data-current={current === id || undefined}
      // Text out of sight can still be reached by keyboard: go to where it can be seen.
      onFocus={() => current !== id && goTo(id)}
      className={styles.act}
    >
      {children}
    </div>
  );

  return (
    <section
      ref={section}
      aria-label="How Wayfinders works"
      data-tone={ACTS.find(({ id }) => id === current)!.tone}
      className={styles.story}
    >
      <span id="how" className={styles.howAnchor} />
      <div data-now={current} className={styles.stage}>
        <div aria-hidden className={styles.progress} />
        <div aria-hidden className={styles.aura}>
          <span />
          <span />
          <span />
        </div>

        <div className={styles.words}>
          {act(
            "curious",
            <>
              <Kicker>For curious learners</Kicker>
              <Reveal
                as="h1"
                text="Every learner starts with a *question.*"
                className="text-[2.7rem] leading-[0.98] sm:text-6xl xl:text-[5rem]"
              />
              <p className={body}>
                Wayfinders gathers the best free learning on the web, chosen by people who teach,
                not by algorithms that want your attention.
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <Button className={styles.shine} onClick={() => goTo("question")}>
                  See how it works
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
              <Kicker>4:00 pm · after class</Kicker>
              <Reveal text="Something sparks your *curiosity.* Pick yours." className={heading} />
              <ul className="flex max-w-xl flex-col items-start gap-2.5">
                {QUESTIONS.map(({ ask }, index) => (
                  <li
                    key={ask}
                    className={styles.stagger}
                    style={{ "--i": index } as CSSProperties}
                  >
                    <button
                      type="button"
                      aria-pressed={choice === index}
                      onClick={() => setChoice(index)}
                      className={styles.choice}
                    >
                      <span aria-hidden className={styles.choiceDot} />
                      {ask}
                    </button>
                  </li>
                ))}
              </ul>
              <p role="status" className="min-h-7 text-lg font-semibold">
                {choice !== undefined && "Good one. Hold that thought."}
              </p>
            </>,
          )}
          {act(
            "storm",
            <>
              <Kicker>6:00 pm · still searching</Kicker>
              <Reveal
                text="You search. A dozen tabs later, you're *more lost.*"
                className={heading}
              />
              <p className="flex max-w-md items-center gap-3 rounded-xl bg-card px-4 py-3 text-lg font-medium text-foreground shadow-[0_4px_0_var(--art-ink)]">
                <Search aria-hidden className="size-5 shrink-0 text-muted-foreground" />
                {question.ask}
              </p>
              <p className={body}>
                Ads, pop-ups, part 1 of 37, and the one good answer buried somewhere. Tap the tabs
                to close them.
              </p>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                <p role="status" className="font-display text-3xl tabular-nums">
                  {openTabs === 0
                    ? "All closed. Breathe out."
                    : `${openTabs} ${openTabs === 1 ? "tab" : "tabs"} open`}
                </p>
                {openTabs === 0 ? (
                  <Button variant="premium" size="sm" onClick={() => setClosed(new Set())}>
                    Open them again
                  </Button>
                ) : (
                  <Button
                    variant="premium"
                    size="sm"
                    onClick={() => setClosed(new Set(TABS.map((_, index) => index)))}
                  >
                    Close every tab
                  </Button>
                )}
              </div>
            </>,
          )}
          {act(
            "path",
            <>
              <Kicker>7:00 pm · a better way</Kicker>
              <Reveal text="A *clear path,* not a pile of links." className={heading} />
              <p className={body}>
                Real educators pick what is worth your time and put it in order. For your question,
                it could look like this:
              </p>
              <ol className={cn(styles.route, "max-w-md space-y-2.5")}>
                {question.route.map((step, index) => (
                  <li
                    key={step}
                    className={cn(
                      styles.stagger,
                      "flex items-center gap-3 rounded-xl bg-card/95 px-4 py-2.5 text-lg font-semibold shadow-[0_3px_0_var(--art-ink)]",
                    )}
                    style={{ "--i": index } as CSSProperties}
                  >
                    <span
                      aria-hidden
                      className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-sm text-primary-foreground"
                    >
                      {index + 1}
                    </span>
                    {step}
                  </li>
                ))}
              </ol>
            </>,
          )}
          {act(
            "wayfinders",
            <>
              <Kicker>This is Wayfinders</Kicker>
              <Reveal text="One calm library of the *best learning* online." className={heading} />
              <p className={body}>
                Every resource is credited to its creator, labelled by level, and checked by a
                person before you see it.
              </p>
              <ul className="flex flex-wrap gap-2">
                {["Credited creators", "Beginner to expert", "Checked by people"].map(
                  (fact, index) => (
                    <li
                      key={fact}
                      className={cn(
                        styles.stagger,
                        "rounded-full border-2 border-foreground bg-card px-3.5 py-1.5 font-semibold",
                      )}
                      style={{ "--i": index } as CSSProperties}
                    >
                      {fact}
                    </li>
                  ),
                )}
              </ul>
            </>,
          )}
          {act(
            "library",
            <>
              <Kicker>9:00 pm · question answered</Kicker>
              <Reveal text="What you learn *stays with you.*" className={heading} />
              <p className={body}>
                Keep what helped on your own shelf, and pick up tomorrow where you stopped tonight.
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href="/register"
                  className={buttonVariants({
                    variant: "premium",
                    className: cn("group", styles.shine),
                  })}
                >
                  Start your library
                  <ArrowRight
                    aria-hidden
                    className="size-4.5 transition-transform duration-200 group-hover:translate-x-1"
                  />
                </Link>
                <Button
                  variant="outline"
                  className="bg-card text-foreground"
                  disabled={KEPT + own >= SHELF_SLOTS}
                  onClick={() => setOwn((count) => count + 1)}
                >
                  <BookPlus aria-hidden className="size-4.5" />
                  Keep a find
                </Button>
              </div>
              <p role="status" className="min-h-7 text-lg">
                {own > 0 && `${KEPT + own} books on your shelf`}
              </p>
            </>,
          )}
        </div>

        <StudyScene
          chapter={current}
          question={question.ask}
          saved={shelf[current] ?? KEPT - 1}
          time={TIMES[current]}
          className={styles.scene}
        >
          <ul aria-label="Open tabs" inert={current !== "storm"} className={styles.tabs}>
            {TABS.map(({ title, x, y, tilt }, index) => (
              <li
                key={title}
                data-closed={closed.has(index) || undefined}
                className={styles.tab}
                style={
                  {
                    "--x": `${x - SCREEN.x}cqw`,
                    "--y": `${(y - SCREEN.y) * 0.72}cqw`,
                    "--r": `${tilt}deg`,
                    "--i": index,
                  } as CSSProperties
                }
              >
                <button
                  type="button"
                  disabled={closed.has(index)}
                  aria-label={`Close tab: ${title}`}
                  onClick={() => setClosed((old) => new Set(old).add(index))}
                >
                  <span aria-hidden className={styles.favicon} />
                  <span className="truncate">{title}</span>
                  <X aria-hidden className={styles.close} />
                </button>
              </li>
            ))}
          </ul>
        </StudyScene>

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
