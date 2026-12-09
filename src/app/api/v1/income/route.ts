import { NextResponse } from "next/server";
import { withApi } from "@/lib/api";
import { getIncomeOverview } from "@/lib/data/income";
import { requireApiUser } from "@/lib/session";

// Доходи поточного періоду; мобілка сама групує їх по днях, як сторінка /income/month
export const GET = withApi(async () => {
  const user = await requireApiUser();
  const overview = await getIncomeOverview(user);

  return NextResponse.json(overview);
});
