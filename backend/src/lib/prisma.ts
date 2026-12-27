import { PrismaPg } from "@prisma/adapter-pg";
import { env } from "@/config/env.js";
import { PrismaClient } from "@/generated/prisma/client.js";

export const prisma = new PrismaClient({
  adapter: new PrismaPg({
    connectionString: env.DATABASE_URL,
    // The adapter sends dates in UTC without saying so. In a database set to another time zone,
    // every expiry date would be hours off.
    onConnect: (client) => client.query("SET TIME ZONE 'UTC'"),
  }),
  // The database is remote, so each query costs a round trip. Prisma's own limits (5 s to finish,
  // 2 s to start) are too short for a save that touches several tables.
  transactionOptions: { timeout: 20_000, maxWait: 10_000 },
});
