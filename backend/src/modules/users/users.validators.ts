import { z } from "zod";

export const userIdParams = z.object({ id: z.uuid() });

export type UserIdParams = z.infer<typeof userIdParams>;
