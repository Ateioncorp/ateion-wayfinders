import { z } from "zod";

export const takedownSchema = z.object({
  page: z.string().trim().min(1, "Paste the link of the page").max(600),
  name: z.string().trim().min(2, "Enter your name").max(120),
  email: z.string().trim().pipe(z.email("Enter an email like name@example.com").max(254)),
  message: z
    .string()
    .trim()
    .min(20, "Describe the work and why it should come down")
    .max(4000, "Use at most 4000 characters"),
  isOwner: z.boolean().refine(Boolean, "Confirm this to send the request"),
});
export type TakedownValues = z.infer<typeof takedownSchema>;
