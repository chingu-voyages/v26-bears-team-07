import React from "react";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getClassContext, getGradebookData } from "@/lib/queries";
import { GradebookClient } from "@/components/gradebook-client";

export const dynamic = "force-dynamic";

export default async function GradesPage({
  params,
}: {
  params: Promise<{ classId: string }>;
}) {
  const { classId } = await params;
  const user = await getCurrentUser();
  const [classCtx, gradebook] = await Promise.all([
    getClassContext(classId, user.id),
    getGradebookData(classId),
  ]);

  if (!classCtx) notFound();

  return (
    <GradebookClient
      classId={classId}
      user={user}
      userRole={classCtx.userRole}
      students={gradebook.students}
      assignments={gradebook.assignments}
      submissions={gradebook.submissions}
    />
  );
}
