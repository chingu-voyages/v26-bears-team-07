import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { setSessionCookie } from "@/lib/auth";

export const dynamic = "force-dynamic";

const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().email("Please enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters").max(100),
  roleDefault: z.enum(["teacher", "student"]).default("student"),
  instrument: z.string().trim().min(1).max(60).default("Piano"),
});

const AVATAR_PALETTE = ["#26418F", "#245347", "#8C2D3B", "#9B6820", "#4F46E5"];

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid registration details." },
        { status: 400 }
      );
    }

    const db = getDb();
    const emailNormalized = parsed.data.email.toLowerCase();

    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, emailNormalized))
      .limit(1);

    if (existing[0]) {
      return NextResponse.json(
        { error: "An account with that email already exists. Try signing in instead." },
        { status: 409 }
      );
    }

    const id = `usr_${crypto.randomUUID().slice(0, 10)}`;
    const passwordHash = await bcrypt.hash(parsed.data.password, 10);
    const avatarColor =
      AVATAR_PALETTE[Math.floor(Math.random() * AVATAR_PALETTE.length)];

    await db.insert(users).values({
      id,
      name: parsed.data.name,
      email: emailNormalized,
      passwordHash,
      roleDefault: parsed.data.roleDefault,
      instrument: parsed.data.instrument,
      avatarColor,
      isDemo: false,
    });

    await setSessionCookie(id);

    return NextResponse.json(
      {
        user: {
          id,
          name: parsed.data.name,
          email: emailNormalized,
          roleDefault: parsed.data.roleDefault,
          instrument: parsed.data.instrument,
          avatarColor,
          isDemo: false,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("register error:", err);
    return NextResponse.json(
      { error: "Unable to create account right now." },
      { status: 500 }
    );
  }
}
