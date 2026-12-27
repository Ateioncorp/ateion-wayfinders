import { expect, it } from "vitest";
import type { ResourceCard, ResourceDetail } from "@/features/resources/types";
import { upNext } from "./upNext";

const card = (id: string, format = "video") => ({ id, format }) as ResourceCard;

it("lists related videos first, without this one, repeats or articles", () => {
  const current = {
    ...card("now"),
    related: [card("a"), card("text", "article")],
  } as ResourceDetail;
  const result = upNext(current, [card("now"), card("a"), card("b")]);
  expect(result.map(({ id }) => id)).toEqual(["a", "b"]);
});
