import React from "react";
import { getCurrentUser } from "@/lib/auth";
import { getDashboardData } from "@/lib/queries";
import { DashboardClient } from "@/components/dashboard-client";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getCurrentUser();
  const data = await getDashboardData(user.id);

  return (
    <DashboardClient
      user={user}
      classes={data.classes}
      upcoming={data.upcoming}
      weeklyPracticeMinutes={data.weeklyPracticeMinutes}
      recentLogs={data.recentLogs}
      discoverableClasses={data.discoverableClasses}
    />
  );
}
