// Tests never read the real .env: these values win because dotenv does not override existing ones.
process.env.NODE_ENV = "test";
process.env.DATABASE_URL = "postgresql://test:test@localhost:5432/test";
process.env.CLIENT_URL = "http://localhost:3000";
process.env.JWT_ACCESS_SECRET import { PrismaPg } from "@prisma/adapter-pg";= "test-secret-that-is-long-enough-for-hs256";
