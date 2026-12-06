import { attachDatabasePool } from "@vercel/functions";
import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;

if (!uri) {
  throw new Error("Не задано MONGODB_URI у .env.local");
}

const mongoUri: string = uri;

type MongoState = {
  client: MongoClient;
  // Драйвер закрив топологію, і без нового connect() усі запити падатимуть
  isClosed: boolean;
  connecting: Promise<MongoClient> | null;
};

const globalForMongo = globalThis as typeof globalThis & {
  mongoState?: MongoState;
};

function createState(): MongoState {
  const client = new MongoClient(mongoUri, {
    // Закриває неактивні з’єднання до «заморожування» функції на Vercel
    maxIdleTimeMS: 5000,
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 10_000,
    connectTimeoutMS: 10_000,
  });

  attachDatabasePool(client);

  const state: MongoState = { client, isClosed: false, connecting: null };

  // Після невдалого підключення драйвер сам закриває топологію й більше не відновлюється
  client.on("topologyClosed", () => {
    state.isClosed = true;
  });
  client.on("topologyOpening", () => {
    state.isClosed = false;
  });

  return state;
}

const state = (globalForMongo.mongoState ??= createState());

// Той самий об’єкт для better-auth і Mongoose; підміняти його не можна
export const mongoClient = state.client;

// Повторне підключення того самого клієнта, якщо драйвер його закрив
export async function ensureMongoConnected(): Promise<void> {
  if (!state.isClosed) {
    return;
  }

  // Паралельні запити чекають одне підключення, а не відкривають кожен своє
  state.connecting ??= state.client.connect().finally(() => {
    state.connecting = null;
  });

  await state.connecting;
}
