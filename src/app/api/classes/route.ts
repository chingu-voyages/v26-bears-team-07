import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { classes, enrollments } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { getDashboardData } from "@/lib/queries";
import { generateInviteCode } from "@/lib/utils";

export const dynamic = "force-dynamic";

const createClassSchema = z.object({
  name: z.string().trim().min(2, "Class name must be at least 2 characters").max(100),
  section: z.string().trim().max(60).optional().default(""),
  subject: z.string().trim().max(60).optional().default("Music Studio"),
  room: z.string().trim().max(60).optional().default(""),
  description: z.string().trim().max(500).optional().default(""),
  bannerTheme: z.enum(["indigo", "forest", "burgundy", "brass"]).default("indigo"),
});

export async function GET() {
  try {
    const user = await getCurrentUser();
    const data = await getDashboardData(user.id);
    return NextResponse.json(data);
  } catch (err) {
    console.error("GET /api/classes error:", err);
    return NextResponse.json({ error: "Failed to load classes." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    const body = await req.json();
    const parsed = createClassSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid class data." },
        { status: 400 }
      );
    }

    const db = getDb();

    // Generate unique 6-char invite code
    let inviteCode = generateInviteCode();
    for (let attempts = 0; attempts < 5; attempts++) {
      const exists = await db
        .select({ id: classes.id })
        .from(classes)
        .where(eq(classes.inviteCode, inviteCode))
        .limit(1);
      if (!exists[0]) break;
      inviteCode = generateInviteCode();
    }

    const classId = `cls_${crypto.randomUUID().slice(0, 8)}`;

    await db.insert(classes).values({
      id: classId,
      name: parsed.data.name,
      section: parsed.data.section,
      subject: parsed.data.subject || "Music Studio",
      room: parsed.data.room,
      description: parsed.data.description,
      inviteCode,
      bannerTheme: parsed.data.bannerTheme,
      ownerId: user.id,
    });

    await db.insert(enrollments).values({
      id: `enr_${crypto.randomUUID().slice(0, 10)}`,
      classId,
      userId: user.id,
      role: "teacher",
    });

    return NextResponse.json(
      {
        class: {
          id: classId,
          name: parsed.data.name,
          section: parsed.data.section,
          subject: parsed.data.subject || "Music Studio",
          room: parsed.data.room,
          inviteCode,
          bannerTheme: parsed.data.bannerTheme,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/classes error:", err);
    return NextResponse.json({ error: "Failed to create class." }, { status: 500 });
  }
}
