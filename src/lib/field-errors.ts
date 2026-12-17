import "server-only";
import { getTranslations } from "next-intl/server";
import { z } from "zod";
import type { Locale } from "@/i18n/config";
import { COMMENT_MAX_LENGTH } from "@/lib/comment";

export type FieldErrors = Record<string, string[] | undefined>;

const PREFIX = "validation.";

// Числа, які підставляються в тексти помилок
const PARAMS = { commentMax: COMMENT_MAX_LENGTH };

const getValidationTranslator = (locale?: Locale) =>
  locale
    ? getTranslations({ locale, namespace: "validation" })
    : getTranslations("validation");

// Один текст помилки: ключ "validation.*" перекладається, решта лишається як є
export async function translateMessage(
  message: string,
  locale?: Locale,
): Promise<string> {
  if (!message.startsWith(PREFIX)) {
    return message;
  }

  const t = await getValidationTranslator(locale);

  return t(message.slice(PREFIX.length), PARAMS);
}

// Помилки полів мовою користувача: схеми пишуть ключі "validation.*",
// тут вони стають текстом. Без locale — мова сайту з cookie (серверні дії),
// з locale — мова запиту мобільного API
export async function translateFieldErrors(
  error: z.ZodError,
  locale?: Locale,
): Promise<FieldErrors> {
  const t = await getValidationTranslator(locale);
  const { fieldErrors } = z.flattenError(error);

  return Object.fromEntries(
    Object.entries(fieldErrors).map(([field, messages]) => [
      field,
      (messages as string[] | undefined)?.map((message) =>
        message.startsWith(PREFIX)
          ? t(message.slice(PREFIX.length), PARAMS)
          : message,
      ),
    ]),
  );
}
