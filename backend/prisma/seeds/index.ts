import { prisma } from "@/lib/prisma.js";
import { slugify } from "@/utils/slug.js";
import { CATEGORY_NAMES } from "./categories.js";
import { LICENCES, PLANS, SYNONYMS } from "./reference.js";

// Safe to run again: rows that already exist are left as they are, including admin edits.
const skipDuplicates = true;
const categories = await prisma.category.createMany({
  data: CATEGORY_NAMES.map((name, sortOrder) => ({ name, slug: slugify(name), sortOrder })),
  skipDuplicates,
});
const plans = await prisma.plan.createMany({
  data: PLANS.map(({ months, ...plan }) => ({ ...plan, features: { months } })),
  skipDuplicates,
});
const licences = await prisma.licence.createMany({
  data: LICENCES.map(([code, name, url, allowsCommercial, requiresAttribution]) => ({
    code, name, url, allowsCommercial, requiresAttribution,
  })),
  skipDuplicates,
}); // prettier-ignore
const synonyms = await prisma.searchSynonym.createMany({
  data: SYNONYMS.map(([term, synonym]) => ({ term, synonym })),
  skipDuplicates,
});
console.log(
  `Added ${categories.count} categories, ${plans.count} plans, ${licences.count} licences, ${synonyms.count} synonyms`,
);

await prisma.$disconnect();
