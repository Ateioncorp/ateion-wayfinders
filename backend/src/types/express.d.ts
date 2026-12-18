import type { PlatformRole } from "@/generated/prisma/client.js";

declare global {
  namespace Express {
    interface Request {
      /** Set by the authenticate middleware. */
      user?: { id: string; sessionId: string; roles: PlatformRole[]; mfaEnabled: boolean };
    }
  }
}
