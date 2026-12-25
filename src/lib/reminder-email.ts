import { createTranslator } from "next-intl";
import { intlLocales, type Locale } from "@/i18n/config";
import { formatCurrency } from "@/lib/format";
import { SITE_URL } from "@/lib/site";
import type messages from "../../messages/uk.json";

export type ReminderItem = {
  type: "income" | "fixed";
  title: string;
  amount: number;
};

const ENTITIES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

// Назву статті вводить людина, у HTML листа вона йде лише екранованою
export const escapeHtml = (value: string): string =>
  value.replace(/[&<>"']/g, (char) => ENTITIES[char] ?? char);

// Лист-нагадування: одна стаття — усе в темі, кілька — списком.
// createTranslator, а не getTranslations: розклад працює поза запитом сайту
export async function buildReminderEmail(
  items: ReminderItem[],
  locale: Locale,
): Promise<{ subject: string; htmlContent: string }> {
  const { default: localeMessages }: { default: typeof messages } =
    await import(`../../messages/${locale}.json`);
  const t = createTranslator({
    locale,
    messages: localeMessages,
    namespace: "emails.reminder",
  });

  const toLine = ({ title, amount }: ReminderItem): string =>
    `${title}, ${formatCurrency(amount, intlLocales[locale])}`;

  const sections = (["fixed", "income"] as const)
    .map((type) => ({
      heading: t(type),
      lines: items.filter((item) => item.type === type).map(toLine),
    }))
    .filter((section) => section.lines.length > 0);

  const [single] = items.length === 1 ? sections : [];

  return {
    subject: single
      ? `${single.heading}: ${single.lines[0]}`
      : t("subjectMany", { count: items.length }),
    htmlContent: `
      ${sections
        .map(
          ({ heading, lines }) => `
            <p><strong>${heading}:</strong></p>
            <ul>${lines.map((line) => `<li>${escapeHtml(line)}</li>`).join("")}</ul>
          `,
        )
        .join("")}
      <p><a href="${SITE_URL}/settings/budget">${t("link")}</a></p>
      <p>${t("note")}</p>
    `,
  };
}
