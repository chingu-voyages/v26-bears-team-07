import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { announcementComments } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const commentSchema = z.object({
  body: z.string().trim().min(1, "Comment cannot be empty").max(1000),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ classId: string; announcementId: string }> }
) {
  try {
    const { announcementId } = await context.params;
    const user = await getCurrentUser();
    const raw = await req.json();
    const parsed = commentSchema.safeParse(raw);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid comment." },
        { status: 400 }
      );
    }

    const db = getDb();
    const id = `ac_${crypto.randomUUID().slice(0, 10)}`;

    await db.insert(announcementComments).values({
      id,
      announcementId,
      authorId: user.id,
      body: parsed.data.body,
    });

    return NextResponse.json(
      {
        comment: {
          id,
          announcementId,
          body: parsed.data.body,
          authorId: user.id,
          authorName: user.name,
          authorColor: user.avatarColor,
          createdAt: new Date().toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST announcement comment error:", err);
    return NextResponse.json(
      { error: "Failed to post comment." },
      { status: 500 }
    );
  }
}
