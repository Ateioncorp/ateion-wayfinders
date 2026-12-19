/**
 * The reader picks one and carries it through the story. The steps show the idea of a pathway, with
 * formats that are free; they are not real items.
 */
export const QUESTIONS = [
  {
    ask: "Why do we dream?",
    route: ["Start with a short article on sleep", "Watch a university lecture on memory", "Take a first course in neuroscience"],
  },
  {
    ask: "How does a bridge stay up?",
    route: ["Start with the story of one that fell", "Watch a lecture on forces", "Take a first course in structures"],
  },
  {
    ask: "Who decides what money is worth?",
    route: ["Start with an article on how prices move", "Watch a lecture on central banks", "Take a first course in economics"],
  },
  {
    ask: "Why does music give us chills?",
    route: ["Start with a composer taking a song apart", "Watch a lecture on sound and the brain", "Take a first course in harmony"],
  },
] as const; // prettier-ignore
