import React from "react";
import Link from "next/link";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { classes, enrollments, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { JoinCodeClient } from "@/components/join-code-client";

export const dynamic = "force-dynamic";

export default async function JoinByCodePage({
  params,
}: {
  params: Promise<{ inviteCode: string }>;
}) {
  const { inviteCode } = await params;
  const user = await getCurrentUser();
  const db = getDb();
  const code = decodeURIComponent(inviteCode).trim().toUpperCase();

  const [cls] = await db
    .select({
      id: classes.id,
      name: classes.name,
      section: classes.section,
      subject: classes.subject,
      room: classes.room,
      description: classes.description,
      inviteCode: classes.inviteCode,
      bannerTheme: classes.bannerTheme,
      ownerName: users.name,
    })
    .from(classes)
    .innerJoin(users, eq(classes.ownerId, users.id))
    .where(eq(classes.inviteCode, code))
    .limit(1);

  if (!cls) {
    return (
      <div className="mx-auto max-w-md py-16 text-center">
        <h1 className="font-serif text-3xl font-semibold text-[#1B1F2A]">
          Invite Code Not Found
        </h1>
        <p className="mt-2 text-sm text-[#5B6272]">
          No conservatory studio matches invite code{" "}
          <span className="font-mono font-semibold text-[#8C2D3B]">{code}</span>.
          Try <span className="font-mono font-semibold text-[#26418F]">CHOPIN</span>,{" "}
          <span className="font-mono font-semibold text-[#26418F]">JAZZ26</span>, or{" "}
          <span className="font-mono font-semibold text-[#26418F]">BACH04</span>.
        </p>
        <Link
          href="/"
          className="mt-6 inline-block rounded-xl bg-[#26418F] px-5 py-2.5 text-sm font-semibold text-white"
        >
          Return to Studio Dashboard
        </Link>
      </div>
    );
  }

  const [enr] = await db
    .select({ id: enrollments.id })
    .from(enrollments)
    .where(and(eq(enrollments.classId, cls.id), eq(enrollments.userId, user.id)))
    .limit(1);

  return (
    <JoinCodeClient
      classData={cls}
      alreadyEnrolled={Boolean(enr)}
      userName={user.name}
    />
  );
}
