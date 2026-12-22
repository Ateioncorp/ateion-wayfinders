import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { QUESTIONS } from "../questions";
import { TABS } from "../story/tabs";
import { StorySection } from "./StorySection";

beforeEach(() => {
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe = vi.fn();
      disconnect = vi.fn();
    },
  );
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  window.scrollTo = vi.fn() as never;
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("carries the chosen question into the storm and the path", async () => {
  const { container } = render(<StorySection />);
  const chosen = QUESTIONS[2];

  await userEvent.click(screen.getByRole("button", { name: chosen.ask }));
  expect(screen.getByRole("button", { name: chosen.ask })).toHaveAttribute("aria-pressed", "true");
  const act = (id: string) => within(container.querySelector<HTMLElement>(`[data-act="${id}"]`)!);
  expect(act("storm").getByText(chosen.ask)).toBeInTheDocument();
  expect(
    act("path")
      .getAllByRole("listitem")
      .map((item) => item.textContent),
  ).toEqual(chosen.route.map((step, index) => `${index + 1}${step}`));
});

it("closes every tab at once, and only lets the tabs be clicked in the storm", async () => {
  render(<StorySection />);
  expect(screen.getByText(`${TABS.length} tabs open`)).toBeInTheDocument();
  // Tabs can only be clicked during the storm.
  expect(screen.getByRole("list", { name: "Open tabs" })).toHaveAttribute("inert");
  await userEvent.click(screen.getByRole("button", { name: "Close every tab" }));
  expect(screen.getByText("All closed. Breathe out.")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Open them again" }));
  expect(screen.getByText(`${TABS.length} tabs open`)).toBeInTheDocument();
});

it("keeps finds on the shelf until it is full", async () => {
  render(<StorySection />);
  const keep = screen.getByRole("button", { name: "Keep a find" });
  await userEvent.click(keep);
  expect(screen.getByText("4 books on your shelf")).toBeInTheDocument();
  for (let index = 0; index < 10; index++) await userEvent.click(keep);
  expect(screen.getByText("8 books on your shelf")).toBeInTheDocument();
  expect(keep).toBeDisabled();
});

it("scrolls to an act from the chapter list, and when its content gets focus", async () => {
  render(<StorySection />);
  await userEvent.click(screen.getByRole("button", { name: "The tab storm" }));
  expect(window.scrollTo).toHaveBeenCalledTimes(1);
  screen.getByRole("link", { name: "Start your library" }).focus();
  expect(window.scrollTo).toHaveBeenCalledTimes(2);
});

