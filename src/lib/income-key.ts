import { createHash } from "node:crypto";

// Без урахування регістру й зайвих пробілів — це один чекбокс
const normalize = (title: string): string =>
  title.trim().replace(/\s+/g, " ").toLocaleLowerCase("uk");

// 24 hex-символи, щоб id проходив ту саму перевірку, що й ObjectId
export const incomeTitleId = (title: string): string =>
  createHash("sha1").update(normalize(title)).digest("hex").slice(0, 24);
