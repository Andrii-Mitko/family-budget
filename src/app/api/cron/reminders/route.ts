import { NextResponse } from "next/server";
import { sendDueReminders } from "@/services/reminders";

// Листи багатьом сім'ям можуть тривати довше за звичайний запит
export const maxDuration = 60;

// Щодня о 12:00 за Києвом викликає Vercel (див. schedules у vercel.json).
// Vercel сам додає Authorization із CRON_SECRET; без нього маршрут закритий
export async function GET(request: Request): Promise<Response> {
  const secret = process.env.CRON_SECRET;

  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ code: "unauthorized" }, { status: 401 });
  }

  const result = await sendDueReminders();

  // Лише кількість, без пошт і сум. Помилку видно в журналі запусків Vercel
  return NextResponse.json(result, { status: result.failed > 0 ? 500 : 200 });
}
