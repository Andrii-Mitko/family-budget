import { MongoMemoryReplSet } from "mongodb-memory-server-core";
import type { TestProject } from "vitest/node";

declare module "vitest" {
  export interface ProvidedContext {
    mongoUri: string;
  }
}

// Одна тимчасова MongoDB на весь прогін. Набір реплік, як в Atlas,
// щоб працювали й транзакції
export default async function setup(
  project: TestProject,
): Promise<() => Promise<void>> {
  const replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });

  project.provide("mongoUri", replSet.getUri("family-budget-test"));

  return async () => {
    await replSet.stop();
  };
}
