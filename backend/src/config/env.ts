import "dotenv/config";
import { z } from "zod";

const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().positive().default(5000),
    DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
    CLIENT_URL: z.url().transform((url) => url.replace(/\/$/, "")),
    JWT_ACCESS_SECRET: z.string().min(32),
    /** Encrypts authenticator secrets. 32 random bytes, base64: openssl rand -base64 32 */
    MFA_ENCRYPTION_KEY: z
      .string()
      .refine(
        (key) => Buffer.from(key, "base64").length === 32,
        "must be 32 bytes, base64 encoded",
      ),
    /** OAuth client ID for "Sign in with Google". Leave empty to switch Google sign-in off. */
    GOOGLE_CLIENT_ID: z
      .string()
      .trim()
      .optional()
      .transform((id) => id || undefined),
    /** "console" prints emails to the server log and is refused in production. */
    MAIL_TRANSPORT: z.enum(["console"]).default("console"),
  })
  .refine((env) => env.NODE_ENV !== "production" || env.MAIL_TRANSPORT !== "console", {
    path: ["MAIL_TRANSPORT"],
    message: "an email provider is required in production",
  });

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  // Names and reasons only, never the values.
  throw new Error(`Invalid environment variables:\n${z.prettifyError(parsed.error)}`);
}

export const env = parsed.data;
