import { NextResponse } from "next/server";
import { z } from "zod";
import {
  DEMO_STUDENT_ID,
  DEMO_TEACHER_ID,
  getCurrentUser,
  setSessionCookie,
} from "@/lib/auth";

export const dynamic = "force-dynamic";

const schema = z.object({
  persona: z.enum(["teacher", "student"]),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid persona selection." },
        { status: 400 }
      );
    }

    const targetId =
      parsed.data.persona === "teacher" ? DEMO_TEACHER_ID : DEMO_STUDENT_ID;

    await setSessionCookie(targetId);
    const user = await getCurrentUser();
    return NextResponse.json({ user });
  } catch (err) {
    console.error("switch-persona error:", err);
    return NextResponse.json(
      { error: "Failed to switch persona." },
      { status: 500 }
    );
  }
}
