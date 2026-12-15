import { redirect } from "next/navigation";

// Доходи за місяць тепер на сторінці "Доходи", як у застосунку
export default function IncomeMonthPage() {
  redirect("/income");
}
