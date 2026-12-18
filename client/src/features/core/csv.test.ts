import { it, expect } from "vitest";
import { parseCsv, header } from "./csv";
it("previews quoted fields and rejects incomplete or unsafe rows", () => {
  const csv =
    header + '\n"Logic, part 1",Basics,article,Source,https://example.test,logic,Link only';
  expect(parseCsv(csv)[0]?.title).toBe("Logic, part 1");
  expect(() => parseCsv(csv.replace("https:", "javascript:"))).toThrow();
  expect(() => parseCsv(csv + ",extra")).toThrow();
  expect(() => parseCsv(header)).toThrow();
});
