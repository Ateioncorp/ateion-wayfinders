import { prisma } from "@/lib/prisma.js";
import { slugify } from "@/utils/slug.js";
import { CATEGORY_NAMES } from "./categories.js";
import { seedCatalogue } from "./catalogue.js";
import { readFileSync } from "node:fs";

// Safe to run again: rows that already exist are left as they are, including admin edits.
const { count } = await prisma.category.createMany({
  data: CATEGORY_NAMES.map((name, sortOrder) => ({ name, slug: slugify(name), sortOrder })),
  skipDuplicates: true,
});
console.log(`Seeded ${count} new categories`);

const terms: { months: number; pricePaise: number }[] = JSON.parse(
  readFileSync(new URL("./plans.json", import.meta.url), "utf8"),
);
await prisma.plan.createMany({
  data: terms.map(({ months, pricePaise }) => ({
    code: "premium-" + months + "m",
    name: months === 1 ? "1 month" : months + " months",
    pricePaise,
    currency: "INR",
    billingInterval: months === 12 ? ("year" as const) : ("month" as const),
  })),
  skipDuplicates: true,
});
await seedCatalogue();
await prisma.$disconnect();
