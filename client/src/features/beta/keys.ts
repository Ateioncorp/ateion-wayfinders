export const betaKeys = {
  all: ["beta"] as const,
  status: () => [...betaKeys.all, "status"] as const,
  surveys: () => [...betaKeys.all, "surveys"] as const,
};
