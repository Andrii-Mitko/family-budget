// Разово: усі, хто зареєструвався до появи підтвердження пошти, вважаються
// підтвердженими, інакше після оновлення вони не зможуть увійти.
// Запуск із папки сайту: node --env-file=.env.local scripts/verify-existing-users.mjs
import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;

if (!uri) {
  console.error(
    "Немає MONGODB_URI. Запускайте так: node --env-file=.env.local scripts/verify-existing-users.mjs",
  );
  process.exit(1);
}

const client = new MongoClient(uri);

try {
  await client.connect();

  const db = client.db();
  const users = db.collection("user");
  const total = await users.countDocuments();
  const result = await users.updateMany(
    { emailVerified: { $ne: true } },
    { $set: { emailVerified: true } },
  );

  console.log(`База: ${db.databaseName}`);
  console.log(`Акаунтів усього: ${total}`);
  console.log(`Позначено підтвердженими: ${result.modifiedCount}`);
} finally {
  await client.close();
}
