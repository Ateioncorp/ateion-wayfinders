import { expect, it } from "vitest";
import { resourceFormSchema, toBody, toFormValues } from "./resourceForm";

const filled = {
  ...toFormValues(),
  title: "Light",
  externalUrl: "https://example.test/light",
  primaryCategoryId: "a",
};

it("turns typed lists and empty boxes into what the API expects", () => {
  const body = toBody({
    ...filled,
    otherCategoryIds: ["a", "b"],
    creators: "Asha Rao, , Ben Lee ",
    prerequisites: "Basic algebra\n\nPatience, lots",
    durationMinutes: "90",
  });
  expect(body).toMatchObject({
    summary: null,
    licenceId: null,
    otherCategoryIds: ["b"],
    creators: ["Asha Rao", "Ben Lee"],
    prerequisites: ["Basic algebra", "Patience, lots"],
    durationMinutes: 90,
  });
});

it.each([
  ["title", ""],
  ["externalUrl", "javascript:alert(1)"],
  ["primaryCategoryId", ""],
  ["durationMinutes", "soon"],
  ["language", "English"],
])("refuses %s = %s", (field, value) => {
  expect(resourceFormSchema.safeParse(filled).success).toBe(true);
  const result = resourceFormSchema.safeParse({ ...filled, [field]: value });
  expect(result.error?.issues[0]?.path).toEqual([field]);
});
