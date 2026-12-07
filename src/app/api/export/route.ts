import { getLocale, getTranslations } from "next-intl/server";
import { toCsv } from "@/lib/csv";
import { getExportRows } from "@/lib/data/export";
import { getTodayIso } from "@/lib/format";
import { requireUser } from "@/lib/session";

const COLUMNS = [
  "type",
  "date",
  "periodFrom",
  "periodTo",
  "group",
  "category",
  "title",
  "author",
  "amount",
  "comment",
] as const;

export async function GET(): Promise<Response> {
  const user = await requireUser();
  const [rows, locale, t] = await Promise.all([
    getExportRows(user),
    getLocale(),
    getTranslations("export"),
  ]);

  const header = COLUMNS.map((column) => t(`columns.${column}`));
  const body = rows.map((row) => [
    t(`types.${row.type}`),
    row.date,
    row.periodFrom,
    row.periodTo,
    row.group,
    row.category,
    row.title,
    row.author,
    row.amount,
    row.comment,
  ]);

  // Український Excel чекає ";" як роздільник і кому в числах
  const isUk = locale === "uk";
  const csv = toCsv([header, ...body], {
    separator: isUk ? ";" : ",",
    decimalComma: isUk,
  });

  // BOM потрібен, щоб Excel правильно прочитав кирилицю
  return new Response(`\uFEFF${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="family-budget-${getTodayIso()}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
