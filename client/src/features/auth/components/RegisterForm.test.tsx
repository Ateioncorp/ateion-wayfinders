import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { ApiRequestError } from "@/lib/apiClient";
import { renderWithProviders } from "../../../../test/renderWithProviders";
import * as api from "../api";
import { RegisterForm } from "./RegisterForm";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("../api");
beforeEach(() => vi.resetAllMocks());

const fill = async () => {
  await userEvent.type(screen.getByLabelText("Your name"), "Asha");
  await userEvent.type(screen.getByLabelText("Email"), "asha@example.test");
  await userEvent.type(screen.getByLabelText("Password"), "a long password");
};
const submit = () => userEvent.click(screen.getByRole("button", { name: "Create account" }));

it("does not send the form without the 18+ declaration and the terms", async () => {
  renderWithProviders(<RegisterForm />);
  await fill();
  await submit();
  expect(await screen.findByText("You must be 18 or older to create an account")).toBeVisible();
  expect(api.register).not.toHaveBeenCalled();
});

it("creates the account and says to check the email", async () => {
  vi.mocked(api.register).mockResolvedValue(null);
  renderWithProviders(<RegisterForm />);
  await fill();
  await userEvent.click(screen.getByLabelText("I am 18 or older"));
  await userEvent.click(screen.getByLabelText(/I accept the terms/));
  await submit();
  expect(await screen.findByRole("heading", { name: "Check your email" })).toBeVisible();
});

it("puts the server's field errors next to their fields", async () => {
  vi.mocked(api.register).mockRejectedValue(
    new ApiRequestError("Invalid", 400, [{ field: "email", message: "Not allowed" }]),
  );
  renderWithProviders(<RegisterForm />);
  await fill();
  await userEvent.click(screen.getByLabelText("I am 18 or older"));
  await userEvent.click(screen.getByLabelText(/I accept the terms/));
  await submit();
  expect(await screen.findByText("Not allowed")).toBeVisible();
  expect(screen.getByLabelText("Email")).toHaveAccessibleDescription("Not allowed");
});

it("ticks off password rules while typing, and explains a bad field on leaving it", async () => {
  renderWithProviders(<RegisterForm />);
  const common = () => screen.getByText(/Not a common word/);
  await userEvent.type(screen.getByLabelText("Email"), "asha@");
  await userEvent.type(screen.getByLabelText("Password"), "Password@123");
  expect(screen.getByText("Enter an email like name@example.com")).toBeVisible();
  expect(common()).toHaveTextContent("(not yet)");

  await userEvent.clear(screen.getByLabelText("Password"));
  await userEvent.type(screen.getByLabelText("Password"), "blue mango umbrella");
  expect(common()).toHaveTextContent("(done)");
});
