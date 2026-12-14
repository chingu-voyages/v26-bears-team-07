import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { assignmentComments } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const schema = z.object({
  body: z.string().trim().min(1, "Comment cannot be empty").max(1000),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ classId: string; assignmentId: string }> }
) {
  try {
    const { assignmentId } = await context.params;
    const user = await getCurrentUser();
    const raw = await req.json();
    const parsed = schema.safeParse(raw);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid comment." },
        { status: 400 }
      );
    }

    const db = getDb();
    const id = `asgc_${crypto.randomUUID().slice(0, 10)}`;

    await db.insert(assignmentComments).values({
      id,
      assignmentId,
      authorId: user.id,
      body: parsed.data.body,
    });

    return NextResponse.json(
      {
        comment: {
          id,
          body: parsed.data.body,
          authorId: user.id,
          authorName: user.name,
          authorColor: user.avatarColor,
          authorRole: user.roleDefault,
          createdAt: new Date().toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST assignment comment error:", err);
    return NextResponse.json(
      { error: "Failed to post comment." },
      { status: 500 }
    );
  }
}
