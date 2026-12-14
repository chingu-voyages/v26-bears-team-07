import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { assignments, type QuizQuestion } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const quizQuestionSchema = z.object({
  id: z.string().min(1),
  prompt: z.string().trim().min(3),
  options: z.array(z.string().trim().min(1)).min(2).max(6),
  correctIndex: z.number().int().min(0),
  explanation: z.string().optional(),
});

const createAssignmentSchema = z.object({
  title: z.string().trim().min(2, "Title is required").max(160),
  instructions: z.string().trim().max(3000).optional().default(""),
  topic: z.string().trim().min(1).max(80).default("Repertoire"),
  type: z
    .enum(["PRACTICE_LOG", "THEORY_QUIZ", "ESSAY", "SHORT_ANSWER"])
    .default("PRACTICE_LOG"),
  points: z.coerce.number().int().min(1).max(1000).default(100),
  dueDate: z.string().nullable().optional(),
  pieceTitle: z.string().trim().max(160).nullable().optional(),
  targetBpm: z.coerce.number().int().min(30).max(260).nullable().optional(),
  practiceGoalMins: z.coerce.number().int().min(5).max(300).nullable().optional(),
  quizJson: z.array(quizQuestionSchema).nullable().optional(),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ classId: string }> }
) {
  try {
    const { classId } = await context.params;
    const user = await getCurrentUser();
    const raw = await req.json();

    // Normalize empty string numeric fields cleanly
    const normalized = {
      ...raw,
      targetBpm:
        raw.targetBpm === "" || raw.targetBpm === undefined || raw.targetBpm === null
          ? null
          : Number(raw.targetBpm),
      practiceGoalMins:
        raw.practiceGoalMins === "" ||
        raw.practiceGoalMins === undefined ||
        raw.practiceGoalMins === null
          ? null
          : Number(raw.practiceGoalMins),
      pieceTitle:
        typeof raw.pieceTitle === "string" && raw.pieceTitle.trim() === ""
          ? null
          : raw.pieceTitle,
      dueDate:
        typeof raw.dueDate === "string" && raw.dueDate.trim() === ""
          ? null
          : raw.dueDate,
    };

    const parsed = createAssignmentSchema.safeParse(normalized);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid assignment details." },
        { status: 400 }
      );
    }

    const db = getDb();
    const id = `asg_${crypto.randomUUID().slice(0, 10)}`;

    let dueDateValue: Date | null = null;
    if (parsed.data.dueDate) {
      // If YYYY-MM-DD, anchor at 18:00 local-ish UTC so it lands on the intended day
      const rawDate = parsed.data.dueDate.includes("T")
        ? parsed.data.dueDate
        : `${parsed.data.dueDate}T18:00:00.000Z`;
      const d = new Date(rawDate);
      if (!Number.isNaN(d.getTime())) {
        dueDateValue = d;
      }
    }

    const quizPayload: QuizQuestion[] | null =
      parsed.data.type === "THEORY_QUIZ" && parsed.data.quizJson?.length
        ? parsed.data.quizJson
        : null;

    await db.insert(assignments).values({
      id,
      classId,
      creatorId: user.id,
      title: parsed.data.title,
      instructions: parsed.data.instructions,
      topic: parsed.data.topic,
      type: parsed.data.type,
      points: parsed.data.points,
      dueDate: dueDateValue,
      pieceTitle: parsed.data.pieceTitle ?? null,
      targetBpm: parsed.data.targetBpm ?? null,
      practiceGoalMins: parsed.data.practiceGoalMins ?? null,
      quizJson: quizPayload,
    });

    return NextResponse.json(
      {
        assignment: {
          id,
          classId,
          title: parsed.data.title,
          topic: parsed.data.topic,
          type: parsed.data.type,
          points: parsed.data.points,
          dueDate: dueDateValue ? dueDateValue.toISOString() : null,
          pieceTitle: parsed.data.pieceTitle ?? null,
          targetBpm: parsed.data.targetBpm ?? null,
          practiceGoalMins: parsed.data.practiceGoalMins ?? null,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST assignment error:", err);
    return NextResponse.json(
      { error: "Failed to create assignment." },
      { status: 500 }
    );
  }
}
