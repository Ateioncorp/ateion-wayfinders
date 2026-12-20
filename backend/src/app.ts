import compression from "compression";
import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "@/config/env.js";
import { errorHandler } from "@/middlewares/errorHandler.js";
import { notFoundHandler } from "@/middlewares/notFoundHandler.js";
import { verifyOrigin } from "@/middlewares/verifyOrigin.js";
import { routes } from "@/routes.js";

export const app = express();

// One proxy in front of the API. Check this against the real hosting before launch: IP rate limits rely on it.
app.set("trust proxy", 1);

app.use(helmet());
app.use(cors({ origin: env.CLIENT_URL, credentials: true }));
app.use(compression());
// A CSV import is larger than any other request.
app.use("/api/admin/resources/import", express.json({ limit: "1mb" }));
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());
app.use(verifyOrigin);

app.use("/api", routes);

app.use(notFoundHandler);
app.use(errorHandler);
