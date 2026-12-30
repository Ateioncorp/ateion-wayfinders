import type { Request, RequestHandler } from "express";
import { currentUser } from "@/middlewares/authenticate.js";
import { sendResponse } from "@/utils/response.js";
import { STATUS_CODES } from "@/utils/statusCodes.js";
import { commentService } from "./comments.service.js";
import type {
  CommentIdParams,
  CreateCommentBody,
  ReportCommentBody,
  SlugParams,
} from "./comments.validators.js";
import type { ListCommentsQuery } from "./comments.validators.js";

export const listComments: RequestHandler<SlugParams> = async (req: Request<SlugParams>, res) => {
  const query = req.query as unknown as ListCommentsQuery; // parsed by validate
  const data = await commentService.list(req.params.slug, query, req.user?.id);
  // Differs per viewer (isMine), so it must not be shared between people.
  res.set("Cache-Control", "private, no-store");
  sendResponse(res, true, data, "Comments");
};

export const createComment: RequestHandler<SlugParams, unknown, CreateCommentBody> = async (
  req,
  res,
) => {
  const comment = await commentService.create(req.params.slug, currentUser(req).id, req.body);
  sendResponse(res, true, comment, "Comment posted", STATUS_CODES.CREATED);
};

export const removeComment: RequestHandler<CommentIdParams> = async (req, res) => {
  await commentService.remove(req.params.id, currentUser(req));
  sendResponse(res, true, null, "Comment removed");
};

export const reportComment: RequestHandler<CommentIdParams, unknown, ReportCommentBody> = async (
  req,
  res,
) => {
  await commentService.report(req.params.id, currentUser(req).id, req.body);
  sendResponse(res, true, null, "Thank you. We will look at it.", STATUS_CODES.CREATED);
};
