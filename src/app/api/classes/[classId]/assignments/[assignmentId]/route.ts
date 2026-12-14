import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { assignments } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ classId: string; assignmentId: string }> }
) {
  try {
    const { classId, assignmentId } = await context.params;
    await getCurrentUser();
    const db = getDb();

    await db
      .delete(assignments)
      .where(
        and(eq(assignments.id, assignmentId), eq(assignments.classId, classId))
      );

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE assignment error:", err);
    return NextResponse.json(
      { error: "Failed to delete assignment." },
      { status: 500 }
    );
  }
}
