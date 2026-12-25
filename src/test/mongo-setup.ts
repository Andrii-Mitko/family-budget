import { afterAll, inject } from "vitest";

// До імпорту @/lib/mongo-client: він читає адресу бази під час завантаження.
// Файли тестів ділять одну базу, але кожен тест створює власні сім'ї
process.env.MONGODB_URI = inject("mongoUri");

afterAll(async () => {
  const { mongoClient } = await import("@/lib/mongo-client");

  await mongoClient.close();
});
