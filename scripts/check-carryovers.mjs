// Звіряє збережені переноси залишку з перерахованими. Без параметрів лише показує:
//   node --env-file=.env.local scripts/check-carryovers.mjs
// Виправляє знайдені розбіжності:
//   node --env-file=.env.local scripts/check-carryovers.mjs --fix
import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;
const shouldFix = process.argv.includes("--fix");

if (!uri) {
  console.error(
    "Немає MONGODB_URI. Запускайте так: node --env-file=.env.local scripts/check-carryovers.mjs",
  );
  process.exit(1);
}

const sum = (rows) => rows.reduce((total, row) => total + row.amount, 0);
const roundMoney = (value) => Math.round(value * 100) / 100;
const formatMoney = (value) => `${value.toLocaleString("uk-UA")} ₴`;

const monthFormat = (options) =>
  new Intl.DateTimeFormat("uk-UA", {
    ...options,
    month: "long",
    timeZone: "UTC",
  });

// Ті самі назви, що й у src/lib/carryover.ts
const getTitle = (from, amount) => {
  const date = new Date(`${from}T12:00:00Z`);
  const genitive = monthFormat({ day: "numeric" })
    .formatToParts(date)
    .find((part) => part.type === "month").value;

  return amount >= 0
    ? `Залишок з\u00a0${genitive}`
    : `Перевитрата за\u00a0${monthFormat({}).format(date)}`;
};

// Розбіжності однієї сім'ї від найстарішого місяця: кожен залежить від попереднього
async function checkFamily(db, familyId, session) {
  const snapshots = await db
    .collection("periodsnapshots")
    .find({ familyId, carriedOver: true }, { session })
    .sort({ from: 1 })
    .toArray();
  const income = await db
    .collection("incomeentries")
    .find({ familyId }, { session })
    .toArray();
  const expenses = await db
    .collection("expenses")
    .find({ familyId }, { session, projection: { date: 1, amount: 1 } })
    .toArray();

  // Правильні суми вже перевірених переносів
  const corrected = new Map();
  const result = { closed: snapshots.length, wrong: [], missing: [] };

  for (const { from, to, items } of snapshots) {
    const inMonth = ({ date }) => date >= from && date <= to;
    const received = income.filter(inMonth).map((entry) => ({
      amount: corrected.get(entry.carryoverFrom) ?? entry.amount,
    }));
    const expected = roundMoney(
      sum(items.filter((item) => item.type === "income")) +
        sum(received) -
        sum(items.filter((item) => item.type === "fixed")) -
        sum(expenses.filter(inMonth)),
    );

    const entry = income.find(({ carryoverFrom }) => carryoverFrom === from);

    if (!entry) {
      if (expected !== 0) {
        result.missing.push({ from, expected });
      }

      continue;
    }

    corrected.set(from, expected);

    if (entry.amount !== expected) {
      result.wrong.push({
        id: entry._id,
        from,
        saved: entry.amount,
        expected,
      });
    }
  }

  return result;
}

const client = new MongoClient(uri);

// Перевірка й виправлення в одній транзакції: запис у сім'ю не дає застосунку
// змінити переноси водночас, див. src/lib/family-lock.ts
const fixFamily = (db, familyId) =>
  client.withSession((session) =>
    session.withTransaction(async () => {
      await db
        .collection("families")
        .updateOne(
          { _id: familyId },
          { $inc: { lockRevision: 1 } },
          { session },
        );

      const { wrong } = await checkFamily(db, familyId, session);

      for (const { id, from, expected } of wrong) {
        await db.collection("incomeentries").updateOne(
          { _id: id },
          {
            $set: {
              amount: expected,
              title: getTitle(from, expected),
              updatedBy: "system",
              updatedAt: new Date(),
            },
          },
          { session },
        );
      }

      return wrong.length;
    }),
  );

try {
  await client.connect();

  const db = client.db();
  const families = await db
    .collection("families")
    .find({}, { projection: { _id: 1 } })
    .toArray();

  let closed = 0;
  let wrong = 0;
  let missing = 0;
  let fixed = 0;

  console.log(`База: ${db.databaseName}`);

  for (const { _id } of families) {
    const result = await checkFamily(db, _id);
    // Без назви сім'ї: вивід можна надсилати
    const label = `Сім'я …${_id.toString().slice(-4)}`;

    closed += result.closed;
    wrong += result.wrong.length;
    missing += result.missing.length;

    for (const { from, saved, expected } of result.wrong) {
      console.log(
        `✗ ${label}, ${from.slice(0, 7)}: збережено ${formatMoney(saved)}, правильно ${formatMoney(expected)}`,
      );
    }

    for (const { from, expected } of result.missing) {
      console.log(
        `? ${label}, ${from.slice(0, 7)}: переносу немає, вийшло б ${formatMoney(expected)}. Схоже, його видалили вручну, тож не чіпаємо`,
      );
    }

    if (shouldFix && result.wrong.length > 0) {
      fixed += await fixFamily(db, _id);
    }
  }

  console.log(`Сімей: ${families.length}, перенесених місяців: ${closed}`);
  console.log(`Неправильних переносів: ${wrong}, видалених: ${missing}`);

  if (shouldFix) {
    console.log(`Виправлено: ${fixed}`);
  } else if (wrong > 0) {
    console.log("Нічого не змінено. Щоб виправити, додайте в кінець --fix");
  }
} finally {
  await client.close();
}
