"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { and, eq, gt, isNull } from "drizzle-orm";
import { db } from "@/db/client";
import { users, passwordResets, circleMemberships } from "@/db/schema";
import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema
} from "@/lib/validation";
import { hashPassword, verifyPasswordOrDummy, createSession, destroySession, revokeSessions } from "@/lib/auth";
import { hashResetToken, newResetToken } from "@/lib/reset-token";
import { safeNext } from "@/lib/safe-redirect";
import { ipFrom, rateCheck, rateLimit, rateReset, waitText } from "@/lib/rate-limit";
import { mailConfigured, passwordChangedEmail, resetPasswordEmail, sendMail } from "@/lib/mailer";
import { resolveSiteUrl } from "@/lib/site";

const RESET_MINUTES = 30;

function callerIp(): string {
  const h = headers();
  return ipFrom((n) => h.get(n));
}

function fail(path: string, message: string, extra?: Record<string, string>): never {
  const params = new URLSearchParams({ error: message, ...extra });
  redirect(`${path}?${params.toString()}`);
}

export async function registerAction(formData: FormData) {
  const raw = {
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? "")
  };
  const parsed = registerSchema.safeParse(raw);
  if (!parsed.success) {
    fail("/register", parsed.error.issues[0]?.message ?? "Check the form and try again.");
  }

  const limited = rateLimit(`register:${callerIp()}`, 10, 60 * 60_000);
  if (!limited.ok) fail("/register", `Too many sign-ups from this connection. Try again in ${waitText(limited.retryAfterSec)}.`);

  const [existing] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, parsed.data.email))
    .limit(1);
  if (existing) {
    fail("/register", "An account with that email already exists.");
  }

  const passwordHash = await hashPassword(parsed.data.password);
  const [user] = await db
    .insert(users)
    .values({
      name: parsed.data.name,
      email: parsed.data.email,
      passwordHash,
      role: "CUSTOMER"
    })
    .returning({ id: users.id, role: users.role });

  await createSession(user.id, user.role as "CUSTOMER");

  redirect(safeNext(formData.get("next")));
}

export async function loginAction(formData: FormData) {
  const raw = {
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? "")
  };
  const next = safeNext(formData.get("next"));
  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) {
    fail("/login", parsed.error.issues[0]?.message ?? "Check the form and try again.", { next });
  }

  // Throttle guessing: a handful of tries per account and a larger allowance per connection.
  const ip = callerIp();
  const perAccount = `login:acct:${parsed.data.email}`;
  const perIp = `login:ip:${ip}`;
  const blocked = rateCheck(perAccount, 8, 15 * 60_000);
  const blockedIp = rateCheck(perIp, 40, 15 * 60_000);
  if (!blocked.ok || !blockedIp.ok) {
    const sec = !blocked.ok ? blocked.retryAfterSec : (blockedIp as { retryAfterSec: number }).retryAfterSec;
    fail("/login", `Too many sign-in attempts. Try again in ${waitText(sec)}.`, { next });
  }

  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, parsed.data.email))
    .limit(1);

  const validPassword = await verifyPasswordOrDummy(parsed.data.password, user?.passwordHash);
  if (!user || !validPassword) {
    rateLimit(perAccount, 8, 15 * 60_000);
    rateLimit(perIp, 40, 15 * 60_000);
    fail("/login", "That email and password don't match.", { next });
  }

  // A suspended or deactivated account must be told so, not bounced silently back to this page.
  if (user.status === "SUSPENDED" || user.status === "DEACTIVATED" || user.disabledAt) {
    fail("/login", "This account can't sign in right now. Please contact us.", { next });
  }

  rateReset(perAccount);
  await createSession(user.id, user.role as "CUSTOMER" | "ARTISAN" | "ADMIN");
  redirect(next);
}

export async function logoutAction() {
  await destroySession();
  redirect("/");
}

export async function joinCircleAction() {
  const { getCurrentUser } = await import("@/lib/auth");
  const { notify } = await import("@/lib/notify");
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/circle");

  const [existing] = await db
    .select({ id: circleMemberships.id })
    .from(circleMemberships)
    .where(eq(circleMemberships.userId, user.id))
    .limit(1);

  if (!existing) {
    await db.insert(circleMemberships).values({ userId: user.id, points: 0 });
    await notify({
      userId: user.id,
      type: "SYSTEM",
      title: "Welcome to the Asili Circle",
      body: "You're now part of the Circle — stories, launches and events will show up here."
    });
  }
  redirect("/circle");
}

// -----------------------------------------------------------------------
// Password reset.
//
// The link goes to the account's email address and nowhere else. The page that
// follows says the same thing whether or not the address has an account, so the
// form cannot be used to find out who is registered. Only a hash of the token is
// stored; the token itself exists in the email and nowhere else.
// -----------------------------------------------------------------------

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function forgotPasswordAction(formData: FormData) {
  const raw = { email: String(formData.get("email") ?? "") };
  const parsed = forgotPasswordSchema.safeParse(raw);
  if (!parsed.success) {
    fail("/forgot-password", parsed.error.issues[0]?.message ?? "Enter a valid email.");
  }

  const ip = callerIp();
  const byIp = rateLimit(`forgot:ip:${ip}`, 10, 60 * 60_000);
  const byEmail = rateLimit(`forgot:email:${parsed.data.email}`, 3, 60 * 60_000);
  // Over the limit: answer exactly as if it had worked, and send nothing.
  if (!byIp.ok || !byEmail.ok) redirect("/forgot-password/sent");

  const isProd = process.env.NODE_ENV === "production";
  const canMail = mailConfigured();
  if (!canMail && isProd) {
    console.error("[auth] Password reset requested but email is not configured. Set RESEND_API_KEY and MAIL_FROM.");
    redirect("/forgot-password/sent?unavailable=1");
  }

  const [user] = await db
    .select({ id: users.id, name: users.name, status: users.status, disabledAt: users.disabledAt })
    .from(users)
    .where(eq(users.email, parsed.data.email))
    .limit(1);

  const eligible = !!user && user.status !== "SUSPENDED" && user.status !== "DEACTIVATED" && !user.disabledAt;
  if (!user || !eligible) {
    await sleep(350 + Math.floor(Math.random() * 250)); // roughly the time a real send takes
    redirect("/forgot-password/sent");
  }

  const token = newResetToken();
  const now = new Date();
  // One live link at a time: asking again retires the earlier one.
  await db
    .update(passwordResets)
    .set({ usedAt: now })
    .where(and(eq(passwordResets.userId, user.id), isNull(passwordResets.usedAt)));
  await db.insert(passwordResets).values({
    userId: user.id,
    token: hashResetToken(token),
    expiresAt: new Date(now.getTime() + RESET_MINUTES * 60_000)
  });

  // The link's host must not come from a forged Host header, so in production it is
  // taken only from the site's own configuration.
  const h = headers();
  const site = resolveSiteUrl({ env: process.env, headers: (n) => h.get(n) });
  if (isProd && (site.source === "request" || site.source === "fallback")) {
    console.error("[auth] Password reset link not sent: set NEXT_PUBLIC_SITE_URL to your public address.");
    redirect("/forgot-password/sent?unavailable=1");
  }
  const url = `${site.url}/reset-password?token=${encodeURIComponent(token)}`;

  if (!canMail) {
    // Local development only (production returned above): print the link instead of sending it.
    console.log(`[auth] Email is not configured. Reset link for ${parsed.data.email}: ${url}`);
    redirect(`/forgot-password/sent?dev=${encodeURIComponent(url)}`);
  }

  const mail = resetPasswordEmail({ name: user.name, url, minutes: RESET_MINUTES });
  const sent = await sendMail({ to: parsed.data.email, ...mail });
  if (!sent.ok) {
    console.error("[auth] Reset email could not be sent:", sent.reason, sent.detail ?? "");
    redirect("/forgot-password/sent?unavailable=1");
  }
  redirect("/forgot-password/sent");
}

export async function resetPasswordAction(formData: FormData) {
  const raw = {
    token: String(formData.get("token") ?? ""),
    password: String(formData.get("password") ?? "")
  };
  const parsed = resetPasswordSchema.safeParse(raw);
  const back = `/reset-password?token=${encodeURIComponent(raw.token)}`;
  if (!parsed.success) {
    fail(back, parsed.error.issues[0]?.message ?? "Check the form.");
  }

  const limited = rateLimit(`reset:ip:${callerIp()}`, 15, 15 * 60_000);
  if (!limited.ok) fail(back, `Too many attempts. Try again in ${waitText(limited.retryAfterSec)}.`);

  const [reset] = await db
    .select()
    .from(passwordResets)
    .where(and(eq(passwordResets.token, hashResetToken(parsed.data.token)), isNull(passwordResets.usedAt), gt(passwordResets.expiresAt, new Date())))
    .limit(1);

  if (!reset) {
    fail("/forgot-password", "That reset link is invalid or has expired. Request a new one.");
  }

  const [owner] = await db
    .select({ name: users.name, email: users.email, status: users.status, disabledAt: users.disabledAt })
    .from(users)
    .where(eq(users.id, reset.userId))
    .limit(1);
  if (!owner || owner.status === "SUSPENDED" || owner.status === "DEACTIVATED" || owner.disabledAt) {
    fail("/forgot-password", "That reset link is invalid or has expired. Request a new one.");
  }

  const passwordHash = await hashPassword(parsed.data.password);
  // Mark the link used first and only continue if this request is the one that used it,
  // so two quick submissions cannot both succeed.
  const claimed = await db
    .update(passwordResets)
    .set({ usedAt: new Date() })
    .where(and(eq(passwordResets.id, reset.id), isNull(passwordResets.usedAt)))
    .returning({ id: passwordResets.id });
  if (claimed.length !== 1) fail("/forgot-password", "That reset link has already been used. Request a new one.");

  await db.update(users).set({ passwordHash }).where(eq(users.id, reset.userId));
  await revokeSessions(reset.userId);

  const notice = passwordChangedEmail({ name: owner.name });
  void sendMail({ to: owner.email, ...notice }).catch(() => undefined);

  redirect("/login?reset=success");
}
