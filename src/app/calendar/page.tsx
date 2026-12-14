import React from "react";
import { getCurrentUser } from "@/lib/auth";
import { getCalendarData } from "@/lib/queries";
import { CalendarClient } from "@/components/calendar-client";

export const dynamic = "force-dynamic";

export default async function CalendarPage() {
  const user = await getCurrentUser();
  const data = await getCalendarData(user.id);
  const now = new Date();
  const todayKey = `${now.getUTCFullYear()}-${String(
    now.getUTCMonth() + 1
  ).padStart(2, "0")}-${String(now.getUTCDate()).padStart(2, "0")}`;

  return (
    <CalendarClient
      classes={data.classes}
      events={data.events}
      initialYear={now.getUTCFullYear()}
      initialMonth={now.getUTCMonth()}
      todayKey={todayKey}
    />
  );
}
