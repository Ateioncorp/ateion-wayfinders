import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { renderWithProviders } from "../../../../test/renderWithProviders";
import { loadYouTubeApi } from "../hooks/loadYouTubeApi";
import { WatchPlayer } from "./WatchPlayer";

vi.mock("../hooks/loadYouTubeApi", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../hooks/loadYouTubeApi")>()),
  loadYouTubeApi: vi.fn(),
}));

const show = () =>
  renderWithProviders(<WatchPlayer videoId="dQw4w9WgXcQ" title="How rivers shape land" />);

beforeEach(() => {
  vi.resetAllMocks();
  window.localStorage.clear();
});

it("loads no YouTube player or script until someone presses play", () => {
  show();
  expect(loadYouTubeApi).not.toHaveBeenCalled();
  expect(document.querySelector("iframe")).toBeNull();
  expect(document.querySelector('script[src*="youtube"]')).toBeNull();
});

it("keeps the controls switched off until the player is ready", () => {
  show();
  expect(screen.getByRole("button", { name: "Play" })).toBeDisabled();
  expect(screen.getByLabelText("Position in the video")).toBeDisabled();
});

it("loads the player when play is pressed", async () => {
  vi.mocked(loadYouTubeApi).mockReturnValue(new Promise(() => {}));
  show();
  await userEvent.click(screen.getByRole("button", { name: "Play How rivers shape land" }));
  expect(loadYouTubeApi).toHaveBeenCalledTimes(1);
  expect(screen.getByText("Getting the player ready")).toBeVisible();
});

it("says so when the player cannot load", async () => {
  vi.mocked(loadYouTubeApi).mockRejectedValue(new Error("The video player did not load"));
  show();
  await userEvent.click(screen.getByRole("button", { name: "Play How rivers shape land" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("The video player did not load");
});

/** Stands in for YouTube's player and remembers where it was told to start. */
const fakeYouTube = () => {
  const starts: unknown[] = [];
  class Player {
    constructor(_slot: HTMLElement, options: { playerVars: { start: number } }) {
      starts.push(options.playerVars.start);
    }
    destroy() {}
  }
  vi.mocked(loadYouTubeApi).mockResolvedValue({ Player } as never);
  return starts;
};

it("resumes where this person stopped when play is pressed", async () => {
  window.localStorage.setItem("wf-resume-dQw4w9WgXcQ", "754");
  const starts = fakeYouTube();
  show();
  await userEvent.click(
    screen.getByRole("button", { name: "Resume How rivers shape land at 12:34" }),
  );
  await vi.waitFor(() => expect(starts).toEqual([754]));
});

it("can start over instead", async () => {
  window.localStorage.setItem("wf-resume-dQw4w9WgXcQ", "754");
  const starts = fakeYouTube();
  show();
  await userEvent.click(screen.getByRole("button", { name: "Start over" }));
  await vi.waitFor(() => expect(starts).toEqual([0]));
});
