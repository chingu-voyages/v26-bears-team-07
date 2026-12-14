import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { assignments, practiceLogs, submissions } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const submitSchema = z.object({
  responseText: z.string().trim().max(4000).optional().default(""),
  practiceMinutes: z.coerce.number().int().min(0).max(600).default(0),
  achievedBpm: z.coerce.number().int().min(30).max(260).nullable().optional(),
  quizAnswers: z.record(z.string(), z.number().int().min(0)).nullable().optional(),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ classId: string; assignmentId: string }> }
) {
  try {
    const { classId, assignmentId } = await context.params;
    const user = await getCurrentUser();
    const raw = await req.json();

    const normalized = {
      ...raw,
      achievedBpm:
        raw.achievedBpm === "" ||
        raw.achievedBpm === undefined ||
        raw.achievedBpm === null
          ? null
          : Number(raw.achievedBpm),
      practiceMinutes:
        raw.practiceMinutes === "" ||
        raw.practiceMinutes === undefined ||
        raw.practiceMinutes === null
          ? 0
          : Number(raw.practiceMinutes),
    };

    const parsed = submitSchema.safeParse(normalized);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid submission data." },
        { status: 400 }
      );
    }

    const db = getDb();

    const [asg] = await db
      .select()
      .from(assignments)
      .where(
        and(eq(assignments.id, assignmentId), eq(assignments.classId, classId))
      )
      .limit(1);

    if (!asg) {
      return NextResponse.json({ error: "Assignment not found." }, { status: 404 });
    }

    // If this is a THEORY_QUIZ with questions, compute auto-score immediately while keeping status visible
    let status: "turned_in" | "graded" = "turned_in";
    let grade: number | null = null;
    let teacherFeedback: string | null = null;
    let gradedAt: Date | null = null;
    let responseText = parsed.data.responseText;

    if (
      asg.type === "THEORY_QUIZ" &&
      asg.quizJson &&
      asg.quizJson.length > 0 &&
      parsed.data.quizAnswers
    ) {
      let correct = 0;
      for (const q of asg.quizJson) {
        if (parsed.data.quizAnswers[q.id] === q.correctIndex) {
          correct++;
        }
      }
      const computedScore = Math.round((correct / asg.quizJson.length) * asg.points);
      status = "graded";
      grade = computedScore;
      gradedAt = new Date();
      teacherFeedback = `Auto-scored Theory Quiz: ${correct}/${asg.quizJson.length} correct answers (${computedScore}/${asg.points} pts).`;
      if (!responseText) {
        responseText = `Completed ${asg.title} (${correct}/${asg.quizJson.length} correct).`;
      }
    }

    const now = new Date();

    const [existing] = await db
      .select()
      .from(submissions)
      .where(
        and(
          eq(submissions.assignmentId, assignmentId),
          eq(submissions.studentId, user.id)
        )
      )
      .limit(1);

    let submissionId: string;

    if (existing) {
      submissionId = existing.id;
      await db
        .update(submissions)
        .set({
          responseText,
          quizAnswersJson: parsed.data.quizAnswers ?? existing.quizAnswersJson,
          practiceMinutes: parsed.data.practiceMinutes,
          achievedBpm: parsed.data.achievedBpm ?? null,
          status,
          grade: status === "graded" ? grade : existing.grade,
          teacherFeedback:
            status === "graded" ? teacherFeedback : existing.teacherFeedback,
          submittedAt: now,
          gradedAt: status === "graded" ? gradedAt : existing.gradedAt,
        })
        .where(eq(submissions.id, existing.id));
    } else {
      submissionId = `sub_${crypto.randomUUID().slice(0, 10)}`;
      await db.insert(submissions).values({
        id: submissionId,
        assignmentId,
        studentId: user.id,
        responseText,
        quizAnswersJson: parsed.data.quizAnswers ?? null,
        practiceMinutes: parsed.data.practiceMinutes,
        achievedBpm: parsed.data.achievedBpm ?? null,
        status,
        grade,
        teacherFeedback,
        submittedAt: now,
        gradedAt,
      });
    }

    // Record practice minutes into practice_logs if provided
    if (parsed.data.practiceMinutes > 0) {
      await db.insert(practiceLogs).values({
        id: `pl_${crypto.randomUUID().slice(0, 10)}`,
        userId: user.id,
        classId,
        assignmentId,
        durationMinutes: parsed.data.practiceMinutes,
        bpm: parsed.data.achievedBpm ?? asg.targetBpm ?? null,
        notes: responseText.slice(0, 200) || `Practice submission for ${asg.title}`,
        loggedAt: now,
      });
    }

    return NextResponse.json({
      submission: {
        id: submissionId,
        status,
        grade,
        teacherFeedback,
        practiceMinutes: parsed.data.practiceMinutes,
        achievedBpm: parsed.data.achievedBpm ?? null,
        responseText,
        submittedAt: now.toISOString(),
        gradedAt: gradedAt ? gradedAt.toISOString() : null,
      },
    });
  } catch (err) {
    console.error("POST submit error:", err);
    return NextResponse.json(
      { error: "Failed to submit assignment." },
      { status: 500 }
    );
  }
}
