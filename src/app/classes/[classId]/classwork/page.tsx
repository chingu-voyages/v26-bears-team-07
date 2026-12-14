import React from "react";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getClassContext, getClassworkData } from "@/lib/queries";
import { ClassworkClient } from "@/components/classwork-client";

export const dynamic = "force-dynamic";

export default async function ClassworkPage({
  params,
}: {
  params: Promise<{ classId: string }>;
}) {
  const { classId } = await params;
  const user = await getCurrentUser();
  const classCtx = await getClassContext(classId, user.id);
  if (!classCtx) notFound();

  const assignments = await getClassworkData(classId, user.id);

  return (
    <ClassworkClient
      classId={classId}
      userRole={classCtx.userRole}
      assignments={assignments}
    />
  );
}
