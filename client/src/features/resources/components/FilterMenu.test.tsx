import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { renderWithProviders } from "../../../../test/renderWithProviders";
import { FilterMenu } from "./FilterMenu";

vi.mock("../hooks/useResources", () => ({ useFilterOptions: () => ({ data: undefined }) }));

const show = (filters = {}) => {
  const onChange = vi.fn();
  const onClear = vi.fn();
  renderWithProviders(
    <FilterMenu
      filters={{ page: 1, ...filters }}
      categories={[]}
      onChange={onChange}
      onClear={onClear}
    />,
  );
  return { onChange, onClear };
};

it("keeps every filter behind one button", async () => {
  const { onChange } = show();
  expect(screen.queryByLabelText("Format")).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Filters" }));
  await userEvent.selectOptions(screen.getByLabelText("Format"), "video");
  expect(onChange).toHaveBeenCalledWith("format", "video");
});

it("says how many are on, and can clear them", async () => {
  const { onClear } = show({ format: "video", difficulty: "beginner" });
  await userEvent.click(screen.getByRole("button", { name: "Filters (2)" }));
  await userEvent.click(screen.getByRole("button", { name: "Clear filters" }));
  expect(onClear).toHaveBeenCalled();
});

it("closes on Escape and gives the focus back to the button", async () => {
  show();
  const button = screen.getByRole("button", { name: "Filters" });
  await userEvent.click(button);
  await userEvent.keyboard("{Escape}");
  expect(screen.queryByLabelText("Format")).not.toBeInTheDocument();
  expect(button).toHaveFocus();
});
