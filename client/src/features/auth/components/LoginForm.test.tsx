import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiRequestError } from "@/lib/apiClient";
import { sessionHint } from "@/lib/sessionHint";
import { renderWithProviders } from "../../../../test/renderWithProviders";
import * as api from "../api";
import { LoginForm } from "./LoginForm";

const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("../api");

const user = {
  id: "1", email: "a@example.test", displayName: "Asha",
  emailVerified: true, mfaEnabled: false, roles: ["learner"], permissions: [],
}; // prettier-ignore

const submit = async () => {
  await userEvent.type(screen.getByLabelText("Email"), user.email);
  await userEvent.type(screen.getByLabelText("Password"), "some password");
  await userEvent.click(screen.getByRole("button", { name: "Log in" }));
};

beforeEach(() => {
  vi.resetAllMocks();
  sessionHint.clear();
});

describe("LoginForm", () => {
  it("logs in and opens the account", async () => {
    vi.mocked(api.login).mockResolvedValue({ mfaRequired: false, user });
    renderWithProviders(<LoginForm />);
    await submit();
    await vi.waitFor(() => expect(push).toHaveBeenCalledWith("/home"));
    expect(sessionHint.get()).toBe(true);
  });

  it("shows the server's refusal and stays signed out", async () => {
    const message = "Email or password is incorrect";
    vi.mocked(api.login).mockRejectedValue(new ApiRequestError(message, 401));
    renderWithProviders(<LoginForm />);
    await submit();
    expect(await screen.findByRole("alert")).toHaveTextContent(message);
    expect(screen.queryByRole("button", { name: /Send the link/ })).not.toBeInTheDocument();
    expect(sessionHint.get()).toBe(false);
  });

  it("offers a new link when the email is not confirmed", async () => {
    vi.mocked(api.login).mockRejectedValue(new ApiRequestError("Confirm your email", 403));
    renderWithProviders(<LoginForm />);
    await submit();
    await userEvent.click(await screen.findByRole("button", { name: "Send the link again" }));
    expect(api.resendVerification).toHaveBeenCalledWith(user.email);
  });

  it("asks for the second step, and accepts a recovery code instead", async () => {
    vi.mocked(api.login).mockResolvedValue({ mfaRequired: true, challengeToken: "t" });
    vi.mocked(api.loginWithMfa).mockResolvedValue({ mfaRequired: false, user });
    renderWithProviders(<LoginForm />);
    await submit();

    expect(await screen.findByLabelText("6-digit code")).toBeVisible();
    expect(push).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Use a recovery code" }));
    await userEvent.type(screen.getByLabelText("Recovery code"), "abcde-23456");
    await userEvent.click(screen.getByRole("button", { name: "Log in" }));

    expect(api.loginWithMfa).toHaveBeenCalledWith({
      challengeToken: "t",
      recoveryCode: "ABCDE23456",
    });
    expect(push).toHaveBeenCalledWith("/home");
  });
});
