/**
 * Reads CSV as spreadsheets write it: quoted cells may hold commas, line breaks and "" for a quote.
 * Returns the rows as objects keyed by the header, with the line each one starts on.
 */
export const parseCsv = (text: string) => {
  const rows: { line: number; cells: string[] }[] = [];
  let cells: string[] = [];
  let cell = "";
  let quoted = false;
  let line = 1;
  let startLine = 1;
  const source = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");

  const endRow = () => {
    cells.push(cell);
    if (cells.some((value) => value.trim() !== "")) rows.push({ line: startLine, cells });
    cells = [];
    cell = "";
  };
  for (let at = 0; at < source.length; at++) {
    const character = source[at]!;
    if (character === "\n") line++;
    if (quoted) {
      if (character !== '"') cell += character;
      else if (source[at + 1] === '"') cell += source[++at];
      else quoted = false;
    } else if (character === '"' && cell === "") quoted = true;
    else if (character === ",") {
      cells.push(cell);
      cell = "";
    } else if (character === "\n") {
      endRow();
      startLine = line;
    } else cell += character;
  }
  endRow();

  const [header, ...body] = rows;
  const columns = (header?.cells ?? []).map((name) =>
    name.trim().toLowerCase().replace(/\s+/g, "_"),
  );
  return {
    columns,
    /** A quote that never closes swallows the rest of the file. */
    isBroken: quoted,
    rows: body.map(({ line: rowLine, cells: values }) => ({
      line: rowLine,
      values: Object.fromEntries(columns.map((name, i) => [name, (values[i] ?? "").trim()])),
    })),
  };
};
