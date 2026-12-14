import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { enrollments, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const inviteSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  name: z.string().trim().max(80).optional().default(""),
  instrument: z.string().trim().max(60).optional().default("Piano"),
  role: z.enum(["student", "teacher"]).default("student"),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ classId: string }> }
) {
  try {
    const { classId } = await context.params;
    await getCurrentUser();
    const raw = await req.json();
    const parsed = inviteSchema.safeParse(raw);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid invitation details." },
        { status: 400 }
      );
    }

    const db = getDb();
    const emailNorm = parsed.data.email.toLowerCase();

    let [targetUser] = await db
      .select()
      .from(users)
      .where(eq(users.email, emailNorm))
      .limit(1);

    if (!targetUser) {
      const displayName =
        parsed.data.name.trim() ||
        emailNorm
          .split("@")[0]
          .replace(/[._-]+/g, " ")
          .replace(/\b\w/g, (ch) => ch.toUpperCase());

      const id = `usr_${crypto.randomUUID().slice(0, 10)}`;
      const passwordHash = await bcrypt.hash("conservatory2026", 10);

      await db.insert(users).values({
        id,
        name: displayName,
        email: emailNorm,
        passwordHash,
        roleDefault: parsed.data.role,
        instrument: parsed.data.instrument || "Piano",
        avatarColor: parsed.data.role === "teacher" ? "#26418F" : "#245347",
      });

      [targetUser] = await db
        .select()
        .from(users)
        .where(eq(users.id, id))
        .limit(1);
    }

    const [existingEnr] = await db
      .select()
      .from(enrollments)
      .where(
        and(
          eq(enrollments.classId, classId),
          eq(enrollments.userId, targetUser.id)
        )
      )
      .limit(1);

    if (existingEnr) {
      return NextResponse.json({
        alreadyEnrolled: true,
        member: {
          userId: targetUser.id,
          name: targetUser.name,
          email: targetUser.email,
          role: existingEnr.role,
        },
      });
    }

    await db.insert(enrollments).values({
      id: `enr_${crypto.randomUUID().slice(0, 10)}`,
      classId,
      userId: targetUser.id,
      role: parsed.data.role,
    });

    return NextResponse.json(
      {
        alreadyEnrolled: false,
        member: {
          userId: targetUser.id,
          name: targetUser.name,
          email: targetUser.email,
          instrument: targetUser.instrument,
          role: parsed.data.role,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST people error:", err);
    return NextResponse.json(
      { error: "Failed to enroll studio member." },
      { status: 500 }
    );
  }
}
