import { unstable_isUnrecognizedActionError } from "next/navigation";

// Ключ повідомлення з messages.errors. Якщо вкладку відкрито ще до оновлення
// сайту, сервер не знає її дій: повтор не допоможе, треба оновити сторінку
export const getActionErrorKey = <Fallback extends string>(
  error: unknown,
  fallback: Fallback,
): Fallback | "siteUpdated" =>
  unstable_isUnrecognizedActionError(error) ? "siteUpdated" : fallback;
