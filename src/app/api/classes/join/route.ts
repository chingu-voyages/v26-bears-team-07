import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { classes, enrollments } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const joinSchema = z.object({
  inviteCode: z.string().trim().min(3, "Enter a class invite code").max(16),
});

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    const body = await req.json();
    const parsed = joinSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid invite code." },
        { status: 400 }
      );
    }

    const db = getDb();
    const code = parsed.data.inviteCode.trim().toUpperCase();

    const [found] = await db
      .select()
      .from(classes)
      .where(eq(classes.inviteCode, code))
      .limit(1);

    if (!found) {
      return NextResponse.json(
        {
          error: `No studio class found for code "${code}". Check the 6-character code (e.g., BACH04, CHOPIN, JAZZ26).`,
        },
        { status: 404 }
      );
    }

    const [existing] = await db
      .select()
      .from(enrollments)
      .where(
        and(eq(enrollments.classId, found.id), eq(enrollments.userId, user.id))
      )
      .limit(1);

    if (existing) {
      return NextResponse.json({
        alreadyEnrolled: true,
        class: { id: found.id, name: found.name, inviteCode: found.inviteCode },
      });
    }

    await db.insert(enrollments).values({
      id: `enr_${crypto.randomUUID().slice(0, 10)}`,
      classId: found.id,
      userId: user.id,
      role: "student",
    });

    return NextResponse.json(
      {
        alreadyEnrolled: false,
        class: { id: found.id, name: found.name, inviteCode: found.inviteCode },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/classes/join error:", err);
    return NextResponse.json({ error: "Failed to join class." }, { status: 500 });
  }
}
