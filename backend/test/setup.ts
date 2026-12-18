// Tests never read the real .env: these values win because dotenv does not override existing ones.
process.env.NODE_ENV = "test";
process.env.CLIENT_URL = "http://localhost:3000";
process.env.JWT_ACCESS_SECRET = "test-secret-that-is-long-enough-for-hs256";
process.env.MFA_ENCRYPTION_KEY = "MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY="; // 32 bytes, tests only

// Integration tests (test/integration) run only when TEST_DATABASE_URL is set, and they empty its tables.
process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? "postgresql://test:test@localhost:5432/test";
