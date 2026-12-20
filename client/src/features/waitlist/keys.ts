export const waitlistKeys = {
  all: ["waitlist"] as const,
  plans: () => [...waitlistKeys.all, "plans"] as const,
  mine: () => [...waitlistKeys.all, "mine"] as const,
};
