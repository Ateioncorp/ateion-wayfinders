import { app } from "@/app.js";
import { env } from "@/config/env.js";
import { prisma } from "@/lib/prisma.js";
import { logger } from "@/utils/logger.js";

const server = app.listen(env.PORT, (error) => {
  if (error) throw error;
  logger.info(`Server is running on port ${env.PORT}`);
});

const shutdown = () => {
  server.close(() => {
    void prisma.$disconnect().finally(() => process.exit(0));
  });
};

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
