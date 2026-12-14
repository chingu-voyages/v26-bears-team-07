import React from "react";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getClassContext, getClassStreamData } from "@/lib/queries";
import { StreamClient } from "@/components/stream-client";

export const dynamic = "force-dynamic";

export default async function ClassStreamPage({
  params,
}: {
  params: Promise<{ classId: string }>;
}) {
  const { classId } = await params;
  const user = await getCurrentUser();
  const classCtx = await getClassContext(classId, user.id);
  if (!classCtx) notFound();

  const streamData = await getClassStreamData(classId);

  return (
    <StreamClient
      classId={classId}
      inviteCode={classCtx.inviteCode}
      user={user}
      userRole={classCtx.userRole}
      announcements={streamData.announcements}
      upcomingAssignments={streamData.upcomingAssignments}
    />
  );
}
