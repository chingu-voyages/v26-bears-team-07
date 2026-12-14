import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { assignments, submissions } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const gradeSchema = z.object({
  studentId: z.string().min(1),
  grade: z.coerce.number().int().min(0).max(1000),
  teacherFeedback: z.string().trim().max(2000).optional().default(""),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ classId: string; assignmentId: string }> }
) {
  try {
    const { classId, assignmentId } = await context.params;
    await getCurrentUser();
    const raw = await req.json();
    const parsed = gradeSchema.safeParse(raw);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid grade values." },
        { status: 400 }
      );
    }

    const db = getDb();

    const [asg] = await db
      .select({ id: assignments.id, points: assignments.points })
      .from(assignments)
      .where(
        and(eq(assignments.id, assignmentId), eq(assignments.classId, classId))
      )
      .limit(1);

    if (!asg) {
      return NextResponse.json({ error: "Assignment not found." }, { status: 404 });
    }

    const now = new Date();
    const clampedGrade = Math.min(parsed.data.grade, asg.points + 20);

    const [existing] = await db
      .select()
      .from(submissions)
      .where(
        and(
          eq(submissions.assignmentId, assignmentId),
          eq(submissions.studentId, parsed.data.studentId)
        )
      )
      .limit(1);

    if (existing) {
      await db
        .update(submissions)
        .set({
          grade: clampedGrade,
          teacherFeedback: parsed.data.teacherFeedback,
          status: "graded",
          gradedAt: now,
        })
        .where(eq(submissions.id, existing.id));
    } else {
      await db.insert(submissions).values({
        id: `sub_${crypto.randomUUID().slice(0, 10)}`,
        assignmentId,
        studentId: parsed.data.studentId,
        responseText: "",
        practiceMinutes: 0,
        status: "graded",
        grade: clampedGrade,
        teacherFeedback: parsed.data.teacherFeedback,
        gradedAt: now,
      });
    }

    return NextResponse.json({
      ok: true,
      grade: clampedGrade,
      teacherFeedback: parsed.data.teacherFeedback,
      status: "graded",
      gradedAt: now.toISOString(),
    });
  } catch (err) {
    console.error("POST grade error:", err);
    return NextResponse.json(
      { error: "Failed to save grade." },
      { status: 500 }
    );
  }
}
