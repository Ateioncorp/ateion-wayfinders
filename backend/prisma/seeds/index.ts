import { prisma } from "@/lib/prisma.js";
import { slugify } from "@/utils/slug.js";
import { CATEGORY_NAMES } from "./categories.js";

// Safe to run again: rows that already exist are left as they are, including admin edits.
const { count } = await prisma.category.createMany({
  data: CATEGORY_NAMES.map((name, sortOrder) => ({ name, slug: slugify(name), sortOrder })),
  skipDuplicates: true,
});
console.log(`Seeded ${count} new categories`);

await prisma.$disconnect();
