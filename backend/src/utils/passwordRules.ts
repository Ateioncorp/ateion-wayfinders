// client/src/lib/passwordRules.ts holds the same rules for live feedback. Change both together.

export const PASSWORD_MIN = 10;
export const PASSWORD_MAX = 128;

/** Words people build weak passwords from: "Password@123", "india2024", "Admin!!!!!!". */
const COMMON = new Set(
  `password passcode passwd pass welcome admin administrator root user guest login letmein changeme
  default secret test testing demo hello helloworld iloveyou loveyou love monkey dragon master
  superman batman pokemon football cricket baseball sunshine princess shadow freedom whatever
  trustno computer internet google facebook instagram samsung apple iphone qwerty qwertyuiop asdf
  asdfghjkl zxcvbnm abc abcd india bharat mumbai delhi krishna ganesh saibaba jaihind student
  teacher school college university learning wayfinder wayfinders ateion`.split(/\s+/),
);
const RUNS = ["abcdefghijklmnopqrstuvwxyz", "01234567890", "qwertyuiop", "asdfghjkl", "zxcvbnm"];
const ALL_RUNS = [...RUNS, ...RUNS.map((run) => [...run].reverse().join(""))];
const LOOKALIKES: Record<string, string> = {
  "@": "a", "4": "a", "3": "e", "1": "i", "!": "i", "0": "o", "$": "s", "5": "s", "7": "t",
}; // prettier-ignore

/** What is left when stretches such as "12345" and "qwerty" count as one character each. */
const withoutRuns = (text: string) => {
  let left = "";
  for (let at = 0; at < text.length;) {
    let end = at + 1;
    while (end < text.length && ALL_RUNS.some((run) => run.includes(text.slice(at, end + 1))))
      end++;
    const length = end - at;
    left += length >= 4 ? text[at] : text.slice(at, end);
    at = end;
  }
  return left;
};

/** Repeated characters, keyboard runs, or one common word with numbers and symbols around it. */
export const isCommonPassword = (password: string): boolean => {
  const text = password.toLowerCase();
  if (new Set(text).size < 5 || withoutRuns(text).length < 6) return true;
  const core = text
    .replace(/^[^a-z]+|[^a-z]+$/g, "")
    .replace(/[@431!0$57]/g, (character) => LOOKALIKES[character]!)
    .replace(/[^a-z]/g, "")
    .replace(/^(.+?)\1+$/, "$1");
  return COMMON.has(core);
};

/** True when little is left after taking out the person's own name and email. */
export const isPersonalPassword = (password: string, details: readonly string[]): boolean => {
  const parts = details
    .flatMap((detail) => [detail.split("@")[0]!, ...detail.split(/[\s@._-]+/)])
    .map((part) => part.toLowerCase())
    .filter((part) => part.length >= 3)
    .sort((a, b) => b.length - a.length);
  const text = password.toLowerCase();
  const left = parts.reduce((rest, part) => rest.replaceAll(part, ""), text);
  return left !== text && left.replace(/[^a-z]/g, "").length < 6;
};

export const PASSWORD_MESSAGES = {
  short: `Use at least ${PASSWORD_MIN} characters`,
  long: `Use at most ${PASSWORD_MAX} characters`,
  common: "This password is too easy to guess. Try a few unrelated words",
  personal: "Do not build your password from your name or email",
} as const;
