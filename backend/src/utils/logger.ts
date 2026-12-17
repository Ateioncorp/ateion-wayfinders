type Context = Record<string, unknown>;

const write = (level: "info" | "warn" | "error", message: string, context?: Context) => {
  console[level](JSON.stringify({ level, time: new Date().toISOString(), message, ...context }));
};

/** Never pass passwords, tokens, access codes, emails or request bodies as context. */
export const logger = {
  info: (message: string, context?: Context) => write("info", message, context),
  warn: (message: string, context?: Context) => write("warn", message, context),
  error: (message: string, error?: unknown, context?: Context) =>
    write("error", message, {
      ...context,
      error:
        error instanceof Error
          ? { name: error.name, message: error.message, stack: error.stack }
          : error,
    }),
};
