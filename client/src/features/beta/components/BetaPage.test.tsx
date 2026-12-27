import { screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { useCurrentUser } from "@/lib/session";
import { renderWithProviders } from "../../../../test/renderWithProviders";
import { useBetaStatus, useBetaSurveys, useRespondToSurvey, useSubmitBetaFeedback } from "../hooks";
import { BetaPage } from "./BetaPage";

vi.mock("../hooks");
vi.mock("@/lib/session");
vi.mock("next/navigation", () => ({ usePathname: () => "/beta" }));

const mutation = () =>
  ({
    isPending: false,
    isSuccess: false,
    error: null,
    mutate: vi.fn(),
  }) as never;

const signedIn = (user: object | undefined) =>
  vi.mocked(useCurrentUser).mockReturnValue({
    user,
    isPending: false,
    isError: false,
    refetch: vi.fn(),
  } as unknown as ReturnType<typeof useCurrentUser>);

beforeEach(() => {
  signedIn(undefined);
  vi.mocked(useBetaStatus).mockReturnValue({
    data: { isBeta: false, cohorts: [] },
    isPending: false,
    isError: false,
    refetch: vi.fn(),
  } as never);
  vi.mocked(useBetaSurveys).mockReturnValue({
    data: [],
    isPending: false,
    isError: false,
    refetch: vi.fn(),
  } as never);
  vi.mocked(useSubmitBetaFeedback).mockReturnValue(mutation());
  vi.mocked(useRespondToSurvey).mockReturnValue(mutation());
});

it("gates beta tools behind sign-in", () => {
  renderWithProviders(<BetaPage />);
  expect(screen.getByText("Log in to open beta tools")).toBeVisible();
});

it("explains beta tools to a signed-in person outside a cohort", () => {
  signedIn({ id: "u1", permissions: [] });
  renderWithProviders(<BetaPage />);
  expect(screen.getByText("Beta tools are for active beta cohorts")).toBeVisible();
});

it("shows active cohorts, feedback form and open surveys to a beta member", () => {
  signedIn({ id: "u1", permissions: [] });
  vi.mocked(useBetaStatus).mockReturnValue({
    data: {
      isBeta: true,
      cohorts: [
        {
          id: "c1",
          name: "Spring pilots",
          accessEndsAt: "2027-01-31T00:00:00.000Z",
          startsAt: "2026-12-01T00:00:00.000Z",
          endsAt: "2027-01-31T00:00:00.000Z",
        },
      ],
    },
    isPending: false,
    isError: false,
    refetch: vi.fn(),
  } as never);
  vi.mocked(useBetaSurveys).mockReturnValue({
    data: [
      {
        id: "s1",
        title: "First impressions",
        description: "Tell us how it went.",
        questions: [{ label: "How was it?", options: ["Useful", "Confusing"] }],
        closesAt: null,
        answered: false,
      },
    ],
    isPending: false,
    isError: false,
    refetch: vi.fn(),
  } as never);
  renderWithProviders(<BetaPage />);
  expect(screen.getByText("You are in the beta")).toBeVisible();
  expect(screen.getByText(/Spring pilots/)).toBeVisible();
  expect(screen.getByLabelText("Your message")).toBeVisible();
  expect(screen.getByRole("button", { name: "Send feedback" })).toBeVisible();
  expect(screen.getByRole("heading", { name: "First impressions" })).toBeVisible();
  expect(screen.getByRole("radio", { name: "Useful" })).toBeVisible();
  expect(screen.getByRole("button", { name: "Submit answers" })).toBeDisabled();
});

it("thanks a member who already answered a survey", () => {
  signedIn({ id: "u1", permissions: [] });
  vi.mocked(useBetaStatus).mockReturnValue({
    data: {
      isBeta: true,
      cohorts: [
        {
          id: "c1",
          name: "Spring pilots",
          accessEndsAt: "2027-01-31T00:00:00.000Z",
          startsAt: "2026-12-01T00:00:00.000Z",
          endsAt: "2027-01-31T00:00:00.000Z",
        },
      ],
    },
    isPending: false,
    isError: false,
    refetch: vi.fn(),
  } as never);
  vi.mocked(useBetaSurveys).mockReturnValue({
    data: [
      {
        id: "s1",
        title: "First impressions",
        description: null,
        questions: [{ label: "How was it?", options: ["Useful", "Confusing"] }],
        closesAt: null,
        answered: true,
      },
    ],
    isPending: false,
    isError: false,
    refetch: vi.fn(),
  } as never);
  renderWithProviders(<BetaPage />);
  expect(screen.getByText("Thank you — you already answered this survey.")).toBeVisible();
  expect(screen.queryByRole("radio", { name: "Useful" })).not.toBeInTheDocument();
});
