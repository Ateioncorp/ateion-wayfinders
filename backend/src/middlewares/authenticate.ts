import type { Request, RequestHandler } from "express";
import { prisma } from "@/lib/prisma.js";
import { ACCESS_COOKIE, verifyAccessToken } from "@/lib/tokens.js";
import { ApiError } from "@/utils/ApiError.js";
import { STATUS_CODES } from "@/utils/statusCodes.js";

const unauthorized = () => new ApiError("Please sign in to continue", STATUS_CODES.UNAUTHORIZED);

/** Reads the session on every request, so logout, suspension and role changes apply at once. */
export const authenticate: RequestHandler = async (req, _res, next) => {
  const token: unknown = req.cookies?.[ACCESS_COOKIE];
  const sessionId = typeof token === "string" ? await verifyAccessToken(token) : null;
  if (!sessionId) throw unauthorized();

  const session = await prisma.authSession.findFirst({
    where: {
      id: sessionId,
      revokedAt: null,
      expiresAt: { gt: new Date() },
      user: { status: "active" },
    },
    select: {
      userId: true,
      user: { select: { mfaEnabledAt: true, roles: { select: { role: true } } } },
    },
  });
  if (!session) throw unauthorized();

  req.user = {
    id: session.userId,
    sessionId,
    roles: session.user.roles.map(({ role }) => role),
    mfaEnabled: session.user.mfaEnabledAt !== null,
  };
  next();
};

/** The signed-in user, for controllers behind authenticate. */
export const currentUser = (req: Pick<Request, "user">) => {
  if (!req.user) throw unauthorized();
  return req.user;
};
