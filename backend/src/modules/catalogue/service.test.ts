import { it, expect } from "vitest";
import { categoryBody, filters, publication, report } from "./service.js";
it("validates subjects, search and report inputs", () => {
  expect(categoryBody.safeParse({ name: " " }).success).toBe(false);
  expect(filters.safeParse({ page: "0" }).success).toBe(false);
  expect(filters.parse({ minutes: "12" }).minutes).toBe(12);
  expect(report.safeParse({ reportType: "takedown", message: "Check" }).success).toBe(false);
  expect(report.safeParse({ reportType: "broken_link", message: "Check" }).success).toBe(false);
  expect(report.safeParse({ reportType: "topic_request", message: "Botany" }).success).toBe(true);
});
it("rejects unsafe URLs and requires explicit clearance before publishing", () => {
  const row = {
    title: "Trees",
    format: "article",
    sourceName: "Test",
    externalUrl: "https://example.test",
    category: "nature",
    summary: "Trees",
    rightsNotes: "External link",
    cleared: true,
  };
  expect(publication(row).slug).toBe("trees");
  for (const bad of [
    { externalUrl: "javascript:alert(1)" },
    { rightsNotes: "" },
    { cleared: false },
    { accessType: "ateion_premium" },
  ]) {
    expect(() => publication({ ...row, ...bad })).toThrow();
  }
});
