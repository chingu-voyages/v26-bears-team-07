import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { classes, enrollments } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const updateSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  section: z.string().trim().max(60).optional(),
  subject: z.string().trim().max(60).optional(),
  room: z.string().trim().max(60).optional(),
  description: z.string().trim().max(500).optional(),
  bannerTheme: z.enum(["indigo", "forest", "burgundy", "brass"]).optional(),
  archived: z.boolean().optional(),
});

async function assertTeacher(classId: string, userId: string) {
  const db = getDb();
  const [enr] = await db
    .select({ role: enrollments.role })
    .from(enrollments)
    .where(and(eq(enrollments.classId, classId), eq(enrollments.userId, userId)))
    .limit(1);
  return enr?.role === "teacher";
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ classId: string }> }
) {
  try {
    const { classId } = await context.params;
    const user = await getCurrentUser();
    const isTeacher = await assertTeacher(classId, user.id);

    if (!isTeacher) {
      return NextResponse.json(
        { error: "Only studio teachers can update class settings." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid updates." },
        { status: 400 }
      );
    }

    const db = getDb();
    await db
      .update(classes)
      .set(parsed.data)
      .where(eq(classes.id, classId));

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("PATCH /api/classes/[classId] error:", err);
    return NextResponse.json({ error: "Failed to update class." }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ classId: string }> }
) {
  try {
    const { classId } = await context.params;
    const user = await getCurrentUser();
    const isTeacher = await assertTeacher(classId, user.id);

    if (!isTeacher) {
      return NextResponse.json(
        { error: "Only studio teachers can delete classes." },
        { status: 403 }
      );
    }

    const db = getDb();
    await db.delete(classes).where(eq(classes.id, classId));
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/classes/[classId] error:", err);
    return NextResponse.json({ error: "Failed to delete class." }, { status: 500 });
  }
}
