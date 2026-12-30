import { Router } from "express";
import { authenticate, currentUser, optionalAuthenticate } from "@/middlewares/authenticate.js";
import { rateLimit } from "@/middlewares/rateLimit.js";
import { validate } from "@/middlewares/validate.js";
import {
  createComment,
  listComments,
  removeComment,
  reportComment,
} from "./comments.controller.js";
import {
  commentIdParams,
  createCommentBody,
  listCommentsQuery,
  reportCommentBody,
  slugParams,
} from "./comments.validators.js";

export const commentRoutes = Router();

const perPerson = (bucket: string, max: number) =>
  rateLimit({ bucket, windowMs: 60 * 60 * 1000, max, key: (req) => currentUser(req).id });

commentRoutes.get(
  "/by-slug/:slug",
  optionalAuthenticate,
  validate({ params: slugParams, query: listCommentsQuery }),
  listComments,
);
commentRoutes.post(
  "/by-slug/:slug",
  authenticate,
  validate({ params: slugParams, body: createCommentBody }),
  perPerson("comment", 20),
  createComment,
);
commentRoutes.delete("/:id", authenticate, validate({ params: commentIdParams }), removeComment);
commentRoutes.post(
  "/:id/report",
  authenticate,
  validate({ params: commentIdParams, body: reportCommentBody }),
  perPerson("comment_report", 10),
  reportComment,
);
