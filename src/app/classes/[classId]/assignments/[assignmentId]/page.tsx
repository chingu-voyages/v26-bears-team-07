import React from "react";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getAssignmentDetailData, getClassContext } from "@/lib/queries";
import { AssignmentDetailClient } from "@/components/assignment-detail-client";

export const dynamic = "force-dynamic";

export default async function AssignmentDetailPage({
  params,
}: {
  params: Promise<{ classId: string; assignmentId: string }>;
}) {
  const { classId, assignmentId } = await params;
  const user = await getCurrentUser();
  const [classCtx, detail] = await Promise.all([
    getClassContext(classId, user.id),
    getAssignmentDetailData(classId, assignmentId, user.id),
  ]);

  if (!classCtx || !detail) {
    notFound();
  }

  return (
    <AssignmentDetailClient
      classId={classId}
      user={user}
      userRole={classCtx.userRole}
      assignment={detail.assignment}
      mySubmission={detail.mySubmission}
      studentRosterSubmissions={detail.studentRosterSubmissions}
      comments={detail.comments}
    />
  );
}
