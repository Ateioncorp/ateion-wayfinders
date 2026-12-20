import { z } from "zod";

const planCode = z.string().min(1, "Choose a plan").max(40);

export const joinWaitlistBody = z.object({
  email: z.string().trim().pipe(z.email("Enter an email like name@example.com").max(254)),
  planCode,
  adultDeclared: z.literal(true, "The waitlist is for people who are 18 or older"),
});
export const joinAsUserBody = z.object({ planCode });
export const leaveWaitlistBody = z.object({ token: z.string().min(1).max(1000) });

export type JoinWaitlistBody = z.infer<typeof joinWaitlistBody>;
export type JoinAsUserBody = z.infer<typeof joinAsUserBody>;
export type LeaveWaitlistBody = z.infer<typeof leaveWaitlistBody>;
