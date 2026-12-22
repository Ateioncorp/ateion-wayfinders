import {
  BadgeCheck,
  Brain,
  Check,
  CirclePlay,
  FileText,
  GraduationCap,
  Landmark,
  Loader,
  Lock,
  Music,
  Search,
  Sparkles,
  Star,
} from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";
import styles from "../StudyScene.module.css";
import type { Chapter } from "../StudyScene";

const delay = (index: number, step: number) =>
  ({ "--delay": `${index * step}ms` }) as CSSProperties;

const ADDRESS: Record<Chapter, string> = {
  curious: "new tab",
  question: "search",
  storm: "search?q=…&page=37&ref=ad",
  path: "wayfinders / path",
  wayfinders: "wayfinders / explore",
  library: "wayfinders / my-shelf",
};

const STEPS = [
  { icon: FileText, kind: "Read", label: "A short article to start", time: "8 min" },
  { icon: CirclePlay, kind: "Watch", label: "A university lecture", time: "45 min" },
  { icon: GraduationCap, kind: "Learn", label: "A free first course", time: "4 weeks" },
];
const CARDS = [
  { colour: "bg-world-day-top", level: "Beginner", icon: Brain },
  { colour: "bg-art-clay", level: "Intermediate", icon: Landmark },
  { colour: "bg-art-night-low", level: "Beginner", icon: Music },
  { colour: "bg-premium", level: "Expert", icon: Sparkles },
];
const SUGGESTIONS = [
  { icon: Brain, label: "Sleep and dreams" },
  { icon: Landmark, label: "How bridges work" },
  { icon: Music, label: "Why music moves us" },
];

/** What is on the laptop, floating beside it. One page per chapter; CSS moves between them. */
export function ScreenWindow({
  chapter,
  question,
  saved,
}: {
  chapter: Chapter;
  question: string;
  saved: number;
}) {
  const page = (ids: Chapter[], children: ReactNode, className?: string) => (
    <div className={cn(styles.page, className)} data-on={ids.includes(chapter) || undefined}>
      {children}
    </div>
  );
  const brand = (
    <p className="flex items-center gap-[1.6cqw] font-display text-[5cqw] leading-none">
      <span className="grid size-[6cqw] place-items-center rounded-full bg-night text-premium">
        <Star className="size-[3.6cqw] fill-current" strokeWidth={0} />
      </span>
      Wayfinders
    </p>
  );

  return (
    <div className={styles.window}>
      <div className={styles.windowBar}>
        <span className="flex gap-[1.2cqw]">
          {["bg-art-clay", "bg-premium", "bg-art-sage"].map((colour) => (
            <span key={colour} className={cn("size-[2.4cqw] rounded-full", colour)} />
          ))}
        </span>
        <span className="flex min-w-0 flex-1 items-center gap-[1.4cqw] rounded-full bg-card px-[2.4cqw] py-[0.9cqw] text-[2.6cqw] font-semibold text-muted-foreground">
          {chapter === "storm" ? (
            <Loader className={cn("size-[3cqw] shrink-0", styles.spin)} />
          ) : (
            <Lock className="size-[2.8cqw] shrink-0" />
          )}
          <span className="truncate">{ADDRESS[chapter]}</span>
        </span>
      </div>

      <div className="relative flex-1">
        {page(
          ["curious", "question"],
          <div className="flex h-full flex-col items-center justify-center gap-[3.4cqw] px-[7cqw]">
            <p className="text-center font-display text-[7cqw] leading-[1.05] text-foreground">
              What do you want to learn today?
            </p>
            <p className="flex w-full items-center gap-[2cqw] rounded-full border-[0.5cqw] border-foreground bg-card px-[3.4cqw] py-[2.4cqw] text-[3.6cqw] font-semibold text-foreground shadow-[0_1cqw_0_var(--foreground)]">
              <Search className="size-[4.2cqw] shrink-0 text-primary" />
              {chapter === "question" ? (
                <span
                  key={question}
                  className={styles.typed}
                  style={{ "--chars": question.length } as CSSProperties}
                >
                  {question}
                </span>
              ) : (
                <span className="text-muted-foreground">Type a question…</span>
              )}
              <span className={styles.caret} />
            </p>
            <ul className="flex flex-wrap justify-center gap-[1.6cqw]">
              {SUGGESTIONS.map(({ icon: Icon, label }, index) => (
                <li
                  key={label}
                  className={cn(
                    styles.pop,
                    "flex items-center gap-[1cqw] rounded-full bg-secondary px-[2.2cqw] py-[1cqw] text-[2.6cqw] font-semibold text-secondary-foreground",
                  )}
                  style={delay(index, 120)}
                >
                  <Icon className="size-[3cqw]" />
                  {label}
                </li>
              ))}
            </ul>
          </div>,
        )}

        {page(
          ["storm"],
          <div className="relative h-full space-y-[2.2cqw] overflow-hidden p-[3.4cqw] text-foreground">
            <p
              className={cn(
                styles.adBanner,
                "rounded-[1.4cqw] px-[3cqw] py-[2.6cqw] text-[3.6cqw] font-black tracking-wide uppercase",
              )}
            >
              Learn everything in 5 min!!!
            </p>
            <p className="text-[2.6cqw] font-semibold text-muted-foreground">
              About 24,000,000 results (page 37)
            </p>
            {[92, 70, 84, 58, 76].map((width, index) => (
              <span
                key={width}
                className={cn(styles.shimmer, "block h-[2.6cqw] rounded-full")}
                style={{ width: `${width}%`, ...delay(index, 140) }}
              />
            ))}
            <div className={styles.popup}>
              <p className="text-[3.8cqw] font-bold">Wait! Don&apos;t go!</p>
              <p className="mt-[0.6cqw] text-[2.6cqw] text-muted-foreground">
                Subscribe to keep reading
              </p>
              <span className="mt-[1.8cqw] block h-[4.4cqw] rounded-[1cqw] bg-primary" />
            </div>
            <p className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-art-ink px-[3cqw] py-[1.8cqw] text-[2.6cqw] text-night-foreground">
              Cookies? 214 partners want to know you.
              <span className="rounded-[0.8cqw] bg-premium px-[1.6cqw] py-[0.4cqw] font-bold text-premium-foreground">
                OK
              </span>
            </p>
          </div>,
          styles.glitch,
        )}

        {page(
          ["path"],
          <div className="flex h-full flex-col px-[4.4cqw] py-[3.4cqw] text-foreground">
            {brand}
            <p className="mt-[3cqw] text-[2.6cqw] font-bold tracking-[0.12em] text-muted-foreground uppercase">
              Your path
            </p>
            <p className="truncate font-display text-[5.4cqw] leading-tight">{question}</p>
            <ol className="relative mt-[2.6cqw] flex-1 space-y-[2.4cqw]">
              <span aria-hidden className={styles.trail} />
              {STEPS.map(({ icon: Icon, kind, label, time }, index) => (
                <li
                  key={label}
                  className={cn(styles.step, "relative flex items-center gap-[2.4cqw]")}
                  style={delay(index, 260)}
                >
                  <span
                    className={cn(
                      styles.node,
                      "grid size-[7cqw] shrink-0 place-items-center rounded-full border-[0.5cqw] border-foreground bg-card",
                    )}
                  >
                    <Icon className="size-[3.6cqw] text-primary" />
                    <Check
                      className={cn(
                        styles.tick,
                        "absolute size-[7cqw] rounded-full bg-art-leaf p-[1.4cqw] text-art-snow",
                      )}
                      strokeWidth={3.5}
                    />
                  </span>
                  <span className="min-w-0 flex-1 rounded-[1.6cqw] bg-card px-[2.6cqw] py-[1.6cqw] shadow-sm">
                    <span className="block text-[2.4cqw] font-bold text-primary uppercase">
                      {kind}
                    </span>
                    <span className="block truncate text-[3.2cqw] font-semibold">{label}</span>
                  </span>
                  <span className="text-[2.4cqw] font-semibold text-muted-foreground">{time}</span>
                </li>
              ))}
            </ol>
          </div>,
        )}

        {page(
          ["wayfinders"],
          <div className="flex h-full flex-col px-[3.6cqw] py-[3cqw] text-foreground">
            <div className="flex items-center justify-between">
              {brand}
              <span className="flex items-center gap-[1cqw] rounded-full bg-night px-[2.2cqw] py-[0.8cqw] text-[2.4cqw] font-semibold text-night-foreground">
                <BadgeCheck className="size-[3cqw] text-premium" />
                Picked by people
              </span>
            </div>
            <div className="mt-[2.6cqw] flex gap-[1.4cqw]">
              {["Science", "History", "Music", "Code"].map((subject, index) => (
                <span
                  key={subject}
                  className={cn(
                    styles.pop,
                    "rounded-full px-[2.4cqw] py-[0.9cqw] text-[2.6cqw] font-semibold",
                    index ? "bg-secondary text-secondary-foreground" : "bg-foreground text-card",
                  )}
                  style={delay(index, 90)}
                >
                  {subject}
                </span>
              ))}
            </div>
            <ul className="mt-[2.6cqw] grid flex-1 grid-cols-2 gap-[2.2cqw]">
              {CARDS.map(({ colour, level, icon: Icon }, index) => (
                <li
                  key={index}
                  className={cn(
                    styles.card,
                    "flex flex-col overflow-hidden rounded-[2cqw] bg-card shadow-md",
                  )}
                  style={delay(index, 130)}
                >
                  <span className={cn("relative grid flex-1 place-items-center", colour)}>
                    <Icon className="size-[7cqw] text-art-snow opacity-90" />
                    <span className="absolute top-[1.2cqw] right-[1.2cqw] grid size-[4.4cqw] place-items-center rounded-full bg-card">
                      <BadgeCheck className="size-[3cqw] text-art-leaf" />
                    </span>
                  </span>
                  <span className="flex items-center justify-between px-[1.8cqw] py-[1.4cqw]">
                    <span className="block h-[1.8cqw] w-1/2 rounded-full bg-border" />
                    <span className="text-[2.2cqw] font-bold text-muted-foreground">{level}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>,
        )}

        {page(
          ["library"],
          <div className="flex h-full flex-col px-[4.4cqw] py-[3.4cqw] text-foreground">
            {brand}
            <p className="mt-[3cqw] font-display text-[7cqw] leading-tight">My shelf</p>
            <p className="text-[3cqw] font-semibold text-muted-foreground">
              {saved} {saved === 1 ? "find" : "finds"} kept · 1 path finished
            </p>
            <div className="mt-[3cqw] rounded-[2cqw] bg-card p-[3cqw] shadow-md">
              <p className="flex items-center justify-between text-[3.2cqw] font-semibold">
                <span className="truncate">{question}</span>
                <span className="flex items-center gap-[0.8cqw] text-art-leaf">
                  <Check className="size-[3.4cqw]" strokeWidth={3} /> 3/3
                </span>
              </p>
              <span className="mt-[1.6cqw] block h-[2.4cqw] overflow-hidden rounded-full bg-border">
                <span className={cn(styles.fill, "block h-full rounded-full bg-art-leaf")} />
              </span>
            </div>
            <div className={cn(styles.pop, "mt-[3cqw] flex items-center gap-[2.4cqw] rounded-[2cqw] border-[0.4cqw] border-dashed border-primary px-[2.6cqw] py-[2cqw]")} style={delay(2, 200)}>
              <CirclePlay className="size-[5cqw] shrink-0 text-primary" />
              <span className="min-w-0">
                <span className="block text-[2.4cqw] font-bold tracking-wide text-primary uppercase">Up next, tomorrow</span>
                <span className="block truncate text-[3.2cqw] font-semibold">A lecture on sleep and memory</span>
              </span>
            </div>
            <ul className="mt-[3cqw] flex gap-[1.6cqw]">
              {Array.from({ length: Math.max(1, saved) }, (_, index) => (
                <li
                  key={index}
                  className={cn(
                    styles.pop,
                    "h-[10cqw] w-[6cqw] rounded-[0.8cqw] border-[0.4cqw] border-foreground",
                  )}
                  style={{
                    background: `var(${["--art-clay", "--art-leaf", "--premium", "--art-night-low", "--art-sage", "--art-clay-deep", "--art-pine", "--world-dusk-mid"][index % 8]})`,
                    ...delay(index, 70),
                  }}
                />
              ))}
            </ul>
          </div>,
        )}
      </div>
    </div>
  );
}
