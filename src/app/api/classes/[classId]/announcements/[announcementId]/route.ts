import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { announcements } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const patchSchema = z.object({
  pinned: z.boolean(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ classId: string; announcementId: string }> }
) {
  try {
    const { classId, announcementId } = await context.params;
    await getCurrentUser();
    const raw = await req.json();
    const parsed = patchSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }

    const db = getDb();
    await db
      .update(announcements)
      .set({ pinned: parsed.data.pinned })
      .where(
        and(
          eq(announcements.id, announcementId),
          eq(announcements.classId, classId)
        )
      );

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("PATCH announcement error:", err);
    return NextResponse.json(
      { error: "Failed to update announcement." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ classId: string; announcementId: string }> }
) {
  try {
    const { classId, announcementId } = await context.params;
    await getCurrentUser();
    const db = getDb();
    await db
      .delete(announcements)
      .where(
        and(
          eq(announcements.id, announcementId),
          eq(announcements.classId, classId)
        )
      );

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE announcement error:", err);
    return NextResponse.json(
      { error: "Failed to delete announcement." },
      { status: 500 }
    );
  }
}
