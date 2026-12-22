/** Splits "a *marked phrase* here" into words, each saying whether it is highlighted. */
export const splitMarked = (text: string) =>
  text.split(" ").reduce<{ word: string; marked: boolean; open: boolean }[]>((words, raw) => {
    const open = words.at(-1)?.open ?? false;
    const marked = open || raw.startsWith("*");
    words.push({ word: raw.replaceAll("*", ""), marked, open: marked && !raw.endsWith("*") });
    return words;
  }, []);
