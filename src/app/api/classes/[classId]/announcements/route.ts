import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { announcements } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const createAnnSchema = z.object({
  body: z.string().trim().min(2, "Announcement cannot be empty").max(2000),
  pinned: z.boolean().optional().default(false),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ classId: string }> }
) {
  try {
    const { classId } = await context.params;
    const user = await getCurrentUser();
    const raw = await req.json();
    const parsed = createAnnSchema.safeParse(raw);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid announcement." },
        { status: 400 }
      );
    }

    const db = getDb();
    const id = `ann_${crypto.randomUUID().slice(0, 10)}`;

    await db.insert(announcements).values({
      id,
      classId,
      authorId: user.id,
      body: parsed.data.body,
      pinned: parsed.data.pinned,
    });

    return NextResponse.json(
      {
        announcement: {
          id,
          classId,
          body: parsed.data.body,
          pinned: parsed.data.pinned,
          authorId: user.id,
          authorName: user.name,
          authorColor: user.avatarColor,
          authorRole: user.roleDefault,
          createdAt: new Date().toISOString(),
          comments: [],
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST announcements error:", err);
    return NextResponse.json(
      { error: "Failed to publish announcement." },
      { status: 500 }
    );
  }
}
