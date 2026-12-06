import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/auth";
import { ensureMongoConnected } from "@/lib/mongo-client";

const handlers = toNextJsHandler(auth);

// Вхід, реєстрація й вихід теж ідуть через цей клієнт; відновлюємо його перед запитом
export async function GET(request: Request): Promise<Response> {
  await ensureMongoConnected();
  return handlers.GET(request);
}

export async function POST(request: Request): Promise<Response> {
  await ensureMongoConnected();
  return handlers.POST(request);
}
