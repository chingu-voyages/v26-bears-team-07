import React from "react";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getClassContext, getPeopleData } from "@/lib/queries";
import { PeopleClient } from "@/components/people-client";

export const dynamic = "force-dynamic";

export default async function PeoplePage({
  params,
}: {
  params: Promise<{ classId: string }>;
}) {
  const { classId } = await params;
  const user = await getCurrentUser();
  const [classCtx, people] = await Promise.all([
    getClassContext(classId, user.id),
    getPeopleData(classId),
  ]);

  if (!classCtx) notFound();

  return (
    <PeopleClient
      classId={classId}
      inviteCode={classCtx.inviteCode}
      userRole={classCtx.userRole}
      teachers={people.teachers}
      students={people.students}
    />
  );
}
