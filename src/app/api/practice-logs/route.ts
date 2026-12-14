import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { practiceLogs } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const logSchema = z.object({
  durationMinutes: z.coerce.number().int().min(1, "Log at least 1 minute").max(480),
  bpm: z.coerce.number().int().min(30).max(260).nullable().optional(),
  notes: z.string().trim().max(500).optional().default(""),
  classId: z.string().nullable().optional(),
  assignmentId: z.string().nullable().optional(),
});

export async function GET() {
  try {
    const user = await getCurrentUser();
    const db = getDb();
    const logs = await db
      .select()
      .from(practiceLogs)
      .where(eq(practiceLogs.userId, user.id))
      .orderBy(desc(practiceLogs.loggedAt))
      .limit(20);

    return NextResponse.json({
      logs: logs.map((l) => ({ ...l, loggedAt: l.loggedAt.toISOString() })),
    });
  } catch (err) {
    console.error("GET practice-logs error:", err);
    return NextResponse.json(
      { error: "Failed to load practice logs." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    const raw = await req.json();
    const parsed = logSchema.safeParse(raw);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid practice log." },
        { status: 400 }
      );
    }

    const db = getDb();
    const id = `pl_${crypto.randomUUID().slice(0, 10)}`;
    const now = new Date();

    await db.insert(practiceLogs).values({
      id,
      userId: user.id,
      classId: parsed.data.classId ?? null,
      assignmentId: parsed.data.assignmentId ?? null,
      durationMinutes: parsed.data.durationMinutes,
      bpm: parsed.data.bpm ?? null,
      notes: parsed.data.notes,
      loggedAt: now,
    });

    return NextResponse.json(
      {
        log: {
          id,
          durationMinutes: parsed.data.durationMinutes,
          bpm: parsed.data.bpm ?? null,
          notes: parsed.data.notes,
          loggedAt: now.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST practice-logs error:", err);
    return NextResponse.json(
      { error: "Failed to log practice session." },
      { status: 500 }
    );
  }
}
