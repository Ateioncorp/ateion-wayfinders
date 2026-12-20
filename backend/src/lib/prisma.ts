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
});
