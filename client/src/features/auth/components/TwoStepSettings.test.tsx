import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { renderWithProviders } from "../../../../test/renderWithProviders";
import * as api from "../api";
import { TwoStepSettings } from "./TwoStepSettings";

vi.mock("../api");

it("shows the QR code and key, then the recovery codes until they are saved", async () => {
  vi.mocked(api.startMfaSetup).mockResolvedValue({
    secret: "ABCDEFGH",
    otpauthUrl: "otpauth://totp/Wayfinders?secret=ABCDEFGH",
  });
  vi.mocked(api.enableMfa).mockResolvedValue({ recoveryCodes: ["ABCDE-23456"] });
  renderWithProviders(<TwoStepSettings isOn={false} isStaff={false} />);

  await userEvent.click(screen.getByRole("button", { name: "Set it up" }));
  expect(await screen.findByTitle("QR code for your app")).toBeInTheDocument();
  expect(screen.getByText("ABCD EFGH")).toBeVisible();

  await userEvent.type(screen.getByLabelText("6-digit code"), "123456");
  await userEvent.click(screen.getByRole("button", { name: "Turn on" }));
  expect(await screen.findByText("ABCDE-23456")).toBeVisible();

  const done = screen.getByRole("button", { name: "Done" });
  expect(done).toBeDisabled();
  await userEvent.click(screen.getByLabelText("I have saved my recovery codes"));
  expect(done).toBeEnabled();
});

it("lets a learner turn it off with a recovery code", async () => {
  vi.mocked(api.disableMfa).mockResolvedValue(null);
  renderWithProviders(<TwoStepSettings isOn isStaff={false} />);

  await userEvent.click(screen.getByRole("button", { name: "Turn off two-step verification" }));
  await userEvent.click(screen.getByRole("button", { name: "Use a recovery code" }));
  await userEvent.type(screen.getByLabelText("Recovery code"), "abcde-23456");
  await userEvent.click(screen.getByRole("button", { name: "Turn off" }));
  expect(api.disableMfa).toHaveBeenCalledWith({ recoveryCode: "ABCDE23456" });
});

it("does not offer that to staff", () => {
  renderWithProviders(<TwoStepSettings isOn isStaff />);
  expect(screen.queryByRole("button", { name: /Turn off/ })).not.toBeInTheDocument();
  expect(screen.getByText(/has to stay on/)).toBeVisible();
});
