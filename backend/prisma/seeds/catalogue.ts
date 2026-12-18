import { prisma } from "@/lib/prisma.js";
import { slugify } from "@/utils/slug.js";
import { CATEGORY_NAMES } from "./categories.js";
import { publication } from "@/modules/catalogue/service.js";

const subjects = [
  [
    "Machine learning",
    "Artificial neural network",
    "Computer vision",
    "Natural language processing",
    "Reinforcement learning",
  ],
  ["Algorithm", "Computer programming", "Data structure", "Operating system", "Database"],
  [
    "Data science",
    "Data visualization",
    "Regression analysis",
    "Sampling (statistics)",
    "Exploratory data analysis",
  ],
  ["Calculus", "Linear algebra", "Quantum mechanics", "Evolution", "Astronomy"],
  ["Robotics", "Civil engineering", "Electronics", "Thermodynamics", "3D printing"],
  [
    "Entrepreneurship",
    "Business model",
    "Marketing",
    "Operations management",
    "Supply chain management",
  ],
  ["Macroeconomics", "Microeconomics", "Inflation", "Compound interest", "Monetary policy"],
  ["Cognitive psychology", "Memory", "Attention", "Social psychology", "Classical conditioning"],
  ["Logic", "Ethics", "Epistemology", "Critical thinking", "Philosophy of science"],
  ["World history", "Cartography", "Human geography", "Silk Road", "Industrial Revolution"],
  ["Graphic design", "Typography", "Color theory", "Industrial design", "Architecture"],
  ["Cinematography", "Film editing", "Photography", "Documentary film", "Animation"],
  ["Music theory", "Rhythm", "Harmony", "Improvisation", "Theatre"],
  ["Linguistics", "Phonetics", "Syntax", "Rhetoric", "Nonverbal communication"],
  ["Exercise physiology", "Biomechanics", "Sleep", "Nutrition", "Motor learning"],
  ["Constitutional law", "Public policy", "Democracy", "International law", "Separation of powers"],
  ["Ecology", "Renewable energy", "Biodiversity", "Conservation biology", "Circular economy"],
  ["Poetry", "Narrative", "Creative writing", "Literary criticism", "Novel"],
  ["Project management", "Mentorship", "Negotiation", "Leadership", "Time management"],
  [
    "Systems thinking",
    "Scientific method",
    "Information literacy",
    "Interdisciplinarity",
    "History of science",
  ],
];
const features = [
  [
    1,
    "CS50 • Introduction to Computer Science",
    "course",
    "Harvard",
    "https://cs50.harvard.edu/x/",
    "Work through programming problems and build a final project.",
  ],
  [
    3,
    "Algebra foundations",
    "course",
    "Khan Academy",
    "https://www.khanacademy.org/math/algebra",
    "Practise equations and functions at your own pace.",
  ],
  [
    17,
    "Pride and Prejudice",
    "book",
    "Project Gutenberg",
    "https://www.gutenberg.org/ebooks/1342",
    "Read Jane Austen’s novel of family, class and first impressions.",
  ],
  [
    17,
    "Frankenstein",
    "book",
    "Project Gutenberg",
    "https://www.gutenberg.org/ebooks/84",
    "Explore the responsibilities of creation in Mary Shelley’s novel.",
  ],
  [
    17,
    "Alice’s Adventures in Wonderland",
    "book",
    "Project Gutenberg",
    "https://www.gutenberg.org/ebooks/11",
    "Follow Lewis Carroll’s playful experiments with language and logic.",
  ],
  [
    11,
    "The Railrodder",
    "video",
    "National Film Board of Canada",
    "https://www.nfb.ca/film/railrodder/",
    "Watch Buster Keaton cross Canada in a silent rail comedy.",
  ],
  [
    3,
    "Universe",
    "documentary",
    "National Film Board of Canada",
    "https://www.nfb.ca/film/universe/",
    "See how filmmakers visualised the cosmos before modern computer graphics.",
  ],
  [
    3,
    "Cosmic Zoom",
    "video",
    "National Film Board of Canada",
    "https://www.nfb.ca/film/cosmic_zoom/",
    "Travel between astronomical and microscopic scales through animation.",
  ],
  [
    9,
    "City of Gold",
    "documentary",
    "National Film Board of Canada",
    "https://www.nfb.ca/film/city_of_gold/",
    "Explore the Klondike gold rush through archival photography.",
  ],
  [
    11,
    "Animated Motion, Part 1",
    "documentary",
    "National Film Board of Canada",
    "https://www.nfb.ca/film/animated_motion_part_1/",
    "Study timing and movement in the first of a series on animation.",
  ],
] as const;
export async function seedCatalogue() {
  const rows = subjects.flatMap((topics, index) =>
    topics.map((title) => ({
      title,
      sourceName: "Wikipedia",
      category: slugify(CATEGORY_NAMES[index]!),
      format: "article",
      externalUrl: "https://en.wikipedia.org/wiki/" + title.replaceAll(" ", "_"),
      summary:
        "Start with this overview of " +
        title.toLowerCase() +
        ". Follow the references to explore the subject in depth.",
    })),
  );
  for (const [index, title, format, sourceName, externalUrl, summary] of features) {
    rows.push({
      title,
      format,
      sourceName,
      externalUrl,
      summary,
      category: slugify(CATEGORY_NAMES[index]!),
    });
  }
  for (const row of rows) {
    const data = publication({
      ...row,
      rightsNotes:
        "Free external link only. Original listing copy, no source media, text or redistribution rights included.",
      cleared: true,
      handpicked: row.format !== "article",
    });
    await prisma.resource.upsert({
      where: { externalUrl: row.externalUrl },
      update: {},
      create: data,
    });
  }
  await prisma.searchSynonym.createMany({
    data: [
      ["ai", "artificial intelligence"],
      ["ai", "machine learning"],
      ["ml", "machine learning"],
      ["coding", "programming"],
      ["maths", "algebra"],
      ["cinema", "film"],
      ["movies", "film"],
    ].map(([term, synonym]) => ({ term: term!, synonym: synonym! })),
    skipDuplicates: true,
  });
}
