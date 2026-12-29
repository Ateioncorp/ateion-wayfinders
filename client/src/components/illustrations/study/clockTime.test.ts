import { expect, it } from "vitest";
import { at, handAngles, secondsOfDay } from "./clockTime";

const dial = (time: number) => {
  const { hour, minute, second } = handAngles(time);
  return [hour % 360, minute % 360, second % 360];
};

it("points the hands where a real clock would", () => {
  expect(dial(at(16))).toEqual([120, 0, 0]);
  expect(dial(at(18))).toEqual([180, 0, 0]);
  expect(dial(at(21))).toEqual([270, 0, 0]);
  expect(dial(at(19, 30))).toEqual([225, 180, 0]);
  expect(dial(at(3, 15) + 20)).toEqual([97.5, 90, 120]);
});

it("reads the local time of day", () => {
  expect(secondsOfDay(new Date(2026, 0, 5, 9, 41, 7))).toBe(at(9, 41) + 7);
});
