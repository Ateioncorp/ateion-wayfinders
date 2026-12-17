import type { RequestHandler } from "express";
import type { ZodType } from "zod";

interface Schemas {
  params?: ZodType;
  query?: ZodType;
  body?: ZodType;
}

/**
 * Replaces params, query and body with their parsed values, so unknown fields are dropped and
 * types are converted before the controller runs. Failures reach errorHandler as a ZodError.
 */
export const validate =
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- lets each controller declare its own types
  (schemas: Schemas): RequestHandler<any, any, any, any> =>
    (req, _res, next) => {
      if (schemas.params) req.params = schemas.params.parse(req.params);
      if (schemas.query) {
        // req.query is a read-only getter in Express 5.
        Object.defineProperty(req, "query", {
          value: schemas.query.parse(req.query),
          configurable: true,
        });
      }
      if (schemas.body) req.body = schemas.body.parse(req.body);
      next();
    };
