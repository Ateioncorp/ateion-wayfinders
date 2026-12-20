/** Plan prices from Blueprint 2, in paise. Admins own them after the first seed. */
export const PLANS = [
  { code: "premium_1m", name: "Premium, 1 month", months: 1, pricePaise: 500_000, billingInterval: "month" },
  { code: "premium_3m", name: "Premium, 3 months", months: 3, pricePaise: 1_000_000 },
  { code: "premium_6m", name: "Premium, 6 months", months: 6, pricePaise: 1_800_000 },
  { code: "premium_12m", name: "Premium, 12 months", months: 12, pricePaise: 3_500_000, billingInterval: "year" },
] as const; // prettier-ignore

/** [code, name, link, allows commercial use, needs attribution] */
export const LICENCES = [
  ["all-rights-reserved", "All rights reserved (link only)", null, false, true],
  ["public-domain", "Public domain", "https://creativecommons.org/publicdomain/mark/1.0/", true, false],
  ["cc0-1.0", "CC0 1.0", "https://creativecommons.org/publicdomain/zero/1.0/", true, false],
  ["cc-by-4.0", "CC BY 4.0", "https://creativecommons.org/licenses/by/4.0/", true, true],
  ["cc-by-sa-4.0", "CC BY-SA 4.0", "https://creativecommons.org/licenses/by-sa/4.0/", true, true],
  ["cc-by-nc-4.0", "CC BY-NC 4.0", "https://creativecommons.org/licenses/by-nc/4.0/", false, true],
  ["cc-by-nc-sa-4.0", "CC BY-NC-SA 4.0", "https://creativecommons.org/licenses/by-nc-sa/4.0/", false, true],
  ["cc-by-nc-nd-4.0", "CC BY-NC-ND 4.0", "https://creativecommons.org/licenses/by-nc-nd/4.0/", false, true],
  ["ateion-owned", "Owned by or licensed to ATEION", null, true, false],
] as const; // prettier-ignore

export const SYNONYMS = [
  ["ai", "artificial intelligence"],
  ["ml", "machine learning"],
  ["nlp", "natural language processing"],
  ["cs", "computer science"],
  ["programming", "coding"],
  ["js", "javascript"],
  ["maths", "mathematics"],
  ["math", "mathematics"],
  ["stats", "statistics"],
  ["econ", "economics"],
  ["film", "cinema"],
  ["movie", "film"],
  ["photo", "photography"],
  ["ux", "user experience"],
  ["startup", "entrepreneurship"],
  ["psych", "psychology"],
  ["climate change", "global warming"],
] as const;
