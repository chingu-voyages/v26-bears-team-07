import React from "react";
import { getCurrentUser } from "@/lib/auth";
import { getCalendarData } from "@/lib/queries";
import { CalendarClient } from "@/components/calendar-client";

export const dynamic = "force-dynamic";

export default async function CalendarPage() {
  const user = await getCurrentUser();
  const data = await getCalendarData(user.id);

  return <CalendarClient classes={data.classes} events={data.events} />;
}
