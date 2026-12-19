import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { QUESTIONS } from "../questions";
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
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
    {} as unknown as RenderingContext as never,
  );
  window.scrollTo = vi.fn() as never;
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("carries the chosen question into the storm and the route", async () => {
  const { container } = render(<StorySection />);
  const act = (id: string) => within(container.querySelector<HTMLElement>(`[data-act="${id}"]`)!);
  const chosen = QUESTIONS[2];

  await userEvent.click(screen.getByRole("button", { name: chosen.ask }));
  expect(screen.getByRole("button", { name: chosen.ask })).toHaveAttribute("aria-pressed", "true");
  expect(act("storm").getByText(chosen.ask)).toBeInTheDocument();
  expect(
    act("route")
      .getAllByRole("listitem")
      .map((item) => item.textContent),
  ).toEqual(chosen.route);
});

it("can close every tab without aiming at them", async () => {
  render(<StorySection />);
  expect(screen.getByText("20 tabs open")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Close every tab" }));
  expect(screen.getByText("All closed. Breathe out.")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Open them again" }));
  expect(screen.getByText("20 tabs open")).toBeInTheDocument();
});

it("scrolls to an act from the chapter list, and when its content gets focus", async () => {
  render(<StorySection />);
  await userEvent.click(screen.getByRole("button", { name: "The storm" }));
  expect(window.scrollTo).toHaveBeenCalledTimes(1);
  screen.getByRole("link", { name: "Start your map" }).focus();
  expect(window.scrollTo).toHaveBeenCalledTimes(2);
});
