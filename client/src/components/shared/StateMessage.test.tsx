import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Button } from "@/components/ui/button";
import { StateMessage } from "./StateMessage";

describe("StateMessage", () => {
  it("announces errors and offers the next step", async () => {
    const retry = vi.fn();
    render(
      <StateMessage
        isError
        title="It failed"
        action={<Button onClick={retry}>Try again</Button>}
      />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("It failed");
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalledOnce();
  });

  it("does not announce an empty state as an error", () => {
    render(<StateMessage title="Nothing saved yet" />);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
