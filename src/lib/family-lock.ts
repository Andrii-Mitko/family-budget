import type { ClientSession, Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { mongoClient } from "@/lib/mongo-client";
import { Family } from "@/models/Family";

// Дії однієї сім'ї по черзі. Кожна транзакція починається із запису в документ сім'ї,
// тож друга не може завершитись поруч із першою: MongoDB повторює її з початку,
// і вона бачить уже готовий результат. Збій посередині скасовує все.
// Запити всередині action ідуть по одному й із session
export async function withFamilyLock(
  familyId: Types.ObjectId,
  action: (session: ClientSession) => Promise<void>,
): Promise<void> {
  await connectDB();

  // Сесія з самого клієнта, а не mongoose.connection.transaction(): той після паузи
  // сервера вважає з'єднання втраченим і чекає до 10 секунд
  await mongoClient.withSession((session) =>
    session.withTransaction(async () => {
      const { matchedCount } = await Family.updateOne(
        { _id: familyId },
        { $inc: { lockRevision: 1 } },
        { session, timestamps: false },
      );

      // Сім'ю щойно видалено
      if (matchedCount === 0) {
        return;
      }

      await action(session);
    }),
  );
}
