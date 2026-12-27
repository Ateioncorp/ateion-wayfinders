import { describe, expect, it } from "vitest";
import {
  createGoalBody,
  goalListQuery,
  resourceProgressBody,
  updateGoalBody,
} from "./library.validators.js";

describe("library progress and goal validators", () => {
  it("needs a status or a note to save progress", () => {
    expect(resourceProgressBody.safeParse({}).success).toBe(false);
    expect(resourceProgressBody.parse({ status: "completed" })).toEqual({ status: "completed" });
    expect(resourceProgressBody.parse({ note: "  " })).toEqual({ note: null });
  });

  it("turns a blank goal filter into no filter", () => {
    expect(goalListQuery.parse({ status: "" })).toEqual({ status: undefined });
    expect(goalListQuery.safeParse({ status: "done" }).success).toBe(false);
  });

  it("validates goal titles and requires a change when updating", () => {
    expect(createGoalBody.safeParse({ title: "x" }).success).toBe(false);
    const goal = createGoalBody.parse({ title: "Finish algebra", targetDate: "2027-01-02" });
    expect(goal.targetDate).toBeInstanceOf(Date);
    expect(updateGoalBody.safeParse({}).success).toBe(false);
    expect(updateGoalBody.parse({ status: "achieved" })).toEqual({ status: "achieved" });
  });
});
