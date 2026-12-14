import React from "react";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getClassContext } from "@/lib/queries";
import { ClassHeader } from "@/components/class-header";

export const dynamic = "force-dynamic";

export default async function ClassLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ classId: string }>;
}) {
  const { classId } = await params;
  const user = await getCurrentUser();
  const classData = await getClassContext(classId, user.id);

  if (!classData) {
    notFound();
  }

  return (
    <div>
      <ClassHeader classData={classData} />
      {children}
    </div>
  );
}
