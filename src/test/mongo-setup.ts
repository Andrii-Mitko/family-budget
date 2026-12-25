import { randomUUID } from "node:crypto";
import { afterAll, inject } from "vitest";

// До імпорту @/lib/mongo-client: він читає адресу бази під час завантаження.
// У кожного файлу тестів своя база на спільному сервері, тож вони не заважають одне одному
process.env.MONGODB_URI = inject("mongoUri").replace(
  "family-budget-test",
  `test-${randomUUID()}`,
);

afterAll(async () => {
  const { mongoClient } = await import("@/lib/mongo-client");

  await mongoClient.close();
});
