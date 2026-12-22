import "server-only";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { eq, and, gt, lt, ne, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { sessions, users } from "@/db/schema";
import { signSessionToken, verifySessionToken } from "@/lib/jwt";
import { SESSION_COOKIE } from "@/lib/auth-constants";
import { avatarSrc } from "@/lib/avatar";

export { SESSION_COOKIE };
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  role: "CUSTOMER" | "ARTISAN" | "ADMIN";
  /**
   * Account state, as of this request. Optional because it is read from a
   * column that did not exist when the session type was written, and because
   * `createSession` legitimately returns a user-shaped object from elsewhere.
   * Absence means "no lifecycle state recorded", which is treated as active.
   */
  status?: "ACTIVE" | "SUSPENDED" | "DEACTIVATED" | null;
  /** Set when an administrator has been disabled by another administrator. */
  disabledAt?: Date | null;
  /** URL of the profile picture, or null when none has been added. */
  avatarSrc?: string | null;
};

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

let dummyHash: string | undefined;
/**
 * Checks a password, and when there is no account to check it against still does
 * the same amount of work, so an unknown email is not faster to refuse than a wrong password.
 */
export async function verifyPasswordOrDummy(password: string, hash: string | null | undefined): Promise<boolean> {
  if (hash) return bcrypt.compare(password, hash);
  dummyHash ??= await bcrypt.hash("not-a-real-password", 10);
  await bcrypt.compare(password, dummyHash);
  return false;
}

/**
 * Creates a DB-backed session and sets the httpOnly cookie. Must be called
 * from a Server Action or Route Handler (Next.js forbids writing cookies
 * during a Server Component render).
 */
export async function createSession(
  userId: string,
  role: CurrentUser["role"]
) {
  const sid = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000);

  const token = await signSessionToken({ sub: userId, sid, role }, SESSION_TTL_SECONDS);

  // A hash of the session id (never the raw id) is stored, purely so a
  // database dump doesn't hand out usable session identifiers.
  const tokenHash = await bcrypt.hash(sid, 4);

  await db.insert(sessions).values({ id: sid, userId, tokenHash, expiresAt });

  // Expired rows are never read again; clear them out as people sign in so the table does not grow forever.
  await db.delete(sessions).where(lt(sessions.expiresAt, new Date())).catch(() => undefined);

  cookies().set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS
  });
}

/** The id of the session making this request, or null. */
export async function getCurrentSessionId(): Promise<string | null> {
  const token = cookies().get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const payload = await verifySessionToken(token);
  return payload?.sid ?? null;
}

/**
 * Signs an account out everywhere. Called when its password changes, so a
 * stolen session does not outlive the password that was just replaced. Pass the
 * current session id to keep that one signed in (a password change from
 * Settings); omit it after a reset, where nobody is signed in yet.
 */
export async function revokeSessions(userId: string, exceptSessionId?: string | null): Promise<void> {
  await db
    .delete(sessions)
    .where(exceptSessionId ? and(eq(sessions.userId, userId), ne(sessions.id, exceptSessionId)) : eq(sessions.userId, userId));
}

export async function destroySession() {
  const token = cookies().get(SESSION_COOKIE)?.value;
  if (token) {
    const payload = await verifySessionToken(token);
    if (payload) {
      await db.delete(sessions).where(eq(sessions.id, payload.sid));
    }
  }
  cookies().delete(SESSION_COOKIE);
}

/**
 * Authoritative session check: verifies the JWT signature/expiry AND that
 * the session row still exists and hasn't expired server-side (so admins
 * revoking a session, or a logout on another device, actually takes
 * effect). Safe to call from Server Components, Server Actions, and Route
 * Handlers (Node runtime only — not Middleware).
 */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const token = cookies().get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const payload = await verifySessionToken(token);
  if (!payload) return null;

  const [row] = await db
    .select()
    .from(sessions)
    .where(and(eq(sessions.id, payload.sid), gt(sessions.expiresAt, new Date())))
    .limit(1);
  if (!row) return null;

  const [user] = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      status: users.status,
      disabledAt: users.disabledAt,
      hasAvatar: sql<number>`${users.avatarUrl} is not null`,
      updatedAt: users.updatedAt
    })
    .from(users)
    .where(eq(users.id, payload.sub))
    .limit(1);
  if (!user) return null;

  // The account's own state, re-read on every request.
  //
  // A session row existing is not evidence that the account may still be used.
  // Suspension deletes the sessions as well, but that only helps the *next*
  // login: a request already in flight, or a token that was validated a
  // microsecond before the delete committed, would otherwise sail through. This
  // is the check that makes the status column a control rather than a label.
  //
  // `disabledAt` is checked for every role, not only administrators, because
  // the column lives on the account and the rule should not depend on who is
  // asking.
  if (user.status === "SUSPENDED" || user.status === "DEACTIVATED" || user.disabledAt) {
    return null;
  }

  const { hasAvatar, updatedAt, ...rest } = user;
  return {
    ...rest,
    avatarSrc: avatarSrc({ id: rest.id, avatarUrl: hasAvatar ? "x" : null, updatedAt })
  } as CurrentUser;
}
