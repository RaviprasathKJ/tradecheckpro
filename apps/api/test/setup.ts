// Server test setup
import { beforeAll, afterAll } from "vitest";

// Mock environment variables for tests
process.env.DATABASE_URL = process.env.DATABASE_URL ?? "postgresql://test:test@localhost:5432/test";
process.env.REDIS_URL = process.env.REDIS_URL ?? "redis://localhost:6379";
process.env.STORAGE_DIR = process.env.STORAGE_DIR ?? "./storage-test";
process.env.NODE_ENV = "test";
process.env.PORT = "4001";
process.env.CORS_ORIGIN = "http://localhost:5173";

beforeAll(() => {
  // Any global setup
});

afterAll(() => {
  // Any global teardown
});
