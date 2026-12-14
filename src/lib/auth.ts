import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { users, type UserRole } from "@/db/schema";

export const SESSION_COOKIE_NAME = "bearclass_session";
export const DEMO_TEACHER_ID = "usr_clara";
export const DEMO_STUDENT_ID = "usr_marcus";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  roleDefault: UserRole;
  instrument: string;
  avatarColor: string;
  isDemo: boolean;
}

function getSecretKey(): Uint8Array {
  const secret =
    process.env.AUTH_SECRET || "bear-class-local-conservatory-dev-secret-key-2026";
  return new TextEncoder().encode(secret);
}

export async function createSessionToken(userId: string): Promise<string> {
  return new SignJWT({ sub: userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(getSecretKey());
}

export async function verifySessionToken(token: string): Promise<string | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    return typeof payload.sub === "string" ? payload.sub : null;
  } catch {
    return null;
  }
}

export async function setSessionCookie(userId: string): Promise<void> {
  const token = await createSessionToken(userId);
  const store = await cookies();
  store.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE_NAME);
}

/**
 * Resolves the active user from the signed HttpOnly cookie, falling back
 * smoothly to the seeded Demo Teacher (Prof. Clara Chen) so visitors enjoy
 * zero login walls on first paint.
 */
export async function getCurrentUser(): Promise<SessionUser> {
  const db = getDb();
  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;

  let userId: string | null = null;
  if (token) {
    userId = await verifySessionToken(token);
  }

  if (userId) {
    const found = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        roleDefault: users.roleDefault,
        instrument: users.instrument,
        avatarColor: users.avatarColor,
        isDemo: users.isDemo,
      })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (found[0]) {
      return found[0];
    }
  }

  // Fallback to default seeded teacher persona (Prof. Clara Chen)
  const fallback = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      roleDefault: users.roleDefault,
      instrument: users.instrument,
      avatarColor: users.avatarColor,
      isDemo: users.isDemo,
    })
    .from(users)
    .where(eq(users.id, DEMO_TEACHER_ID))
    .limit(1);

  if (fallback[0]) {
    return fallback[0];
  }

  // Secondary fallback if DB has any user at all
  const anyUser = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      roleDefault: users.roleDefault,
      instrument: users.instrument,
      avatarColor: users.avatarColor,
      isDemo: users.isDemo,
    })
    .from(users)
    .limit(1);

  if (anyUser[0]) {
    return anyUser[0];
  }

  throw new Error("No users exist in database. Run `pnpm db:seed` first.");
}
