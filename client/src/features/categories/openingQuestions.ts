/** A question to enter each starting category by. Categories added later simply have none. */
const OPENING_QUESTIONS: Record<string, string> = {
  "artificial-intelligence-and-machine-learning": "How does a machine learn to recognise a face?",
  "computer-science-and-programming": "What happens between pressing a key and seeing the letter?",
  "data-science-and-analytics": "When does a pattern mean something, and when is it luck?",
  "science-and-mathematics": "Why can a handful of equations describe a whole planet's path?",
  "engineering-and-technology": "Why does a bridge need to move?",
  "business-and-entrepreneurship": "Why do good products fail?",
  "finance-and-economics": "Who decides what money is worth?",
  "psychology-and-human-behaviour": "Why do we remember some days and lose the rest?",
  "philosophy-and-critical-thinking":
    "What makes an argument good, even when you disagree with it?",
  "history-and-geography": "How did a monsoon wind build trading cities?",
  "design-and-creativity": "Why do some objects need no instructions?",
  "filmmaking-and-photography": "How does a cut make you hold your breath?",
  "music-and-performing-arts": "Why does a minor chord sound sad?",
  "languages-and-communication": "Can you think a thought your language has no word for?",
  "health-fitness-and-human-performance": "What does a muscle do on its rest day?",
  "law-governance-and-public-policy": "How does an idea become a law?",
  "environment-and-sustainability": "What does a forest do when nobody is looking?",
  "literature-and-writing": "How does a first sentence make you stay for the second?",
  "career-and-professional-development": "What would you work on if you started again?",
  "general-knowledge-and-interdisciplinary-studies":
    "What do honeybees and city planners have in common?",
};

export const openingQuestion = (slug: string) => OPENING_QUESTIONS[slug];
