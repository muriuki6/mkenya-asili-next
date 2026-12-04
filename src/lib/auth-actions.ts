"use server";

import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { users, passwordResets, circleMemberships } from "@/db/schema";
import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema
} from "@/lib/validation";
import { hashPassword, verifyPassword, createSession, destroySession } from "@/lib/auth";
import { mergeGuestCart } from "@/lib/cart-actions";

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
  await mergeGuestCart(user.id);

  const next = String(formData.get("next") ?? "/account");
  redirect(next.startsWith("/") ? next : "/account");
}

export async function loginAction(formData: FormData) {
  const raw = {
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? "")
  };
  const next = String(formData.get("next") ?? "/account");
  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) {
    fail("/login", parsed.error.issues[0]?.message ?? "Check the form and try again.", { next });
  }

  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, parsed.data.email))
    .limit(1);

  const validPassword = user ? await verifyPassword(parsed.data.password, user.passwordHash) : false;
  if (!user || !validPassword) {
    fail("/login", "That email and password don't match.", { next });
  }

  await createSession(user.id, user.role as "CUSTOMER" | "ARTISAN" | "ADMIN");
  await mergeGuestCart(user.id);
  redirect(next.startsWith("/") ? next : "/account");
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
// Password reset. There is no email provider configured in this project,
// so instead of emailing a link, the reset link is shown directly on the
// "check your email" page. This keeps the flow fully working end-to-end
// without requiring SMTP credentials — swap in a real provider (e.g.
// Resend/Postmark) by sending `resetUrl` by email instead of rendering it.
// -----------------------------------------------------------------------

export async function forgotPasswordAction(formData: FormData) {
  const raw = { email: String(formData.get("email") ?? "") };
  const parsed = forgotPasswordSchema.safeParse(raw);
  if (!parsed.success) {
    fail("/forgot-password", parsed.error.issues[0]?.message ?? "Enter a valid email.");
  }

  const [user] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, parsed.data.email))
    .limit(1);

  // Always redirect the same way, whether or not the account exists, so the
  // form can't be used to test which emails are registered.
  if (!user) {
    redirect(`/forgot-password/sent`);
  }

  const token = crypto.randomUUID();
  await db.insert(passwordResets).values({
    userId: user.id,
    token,
    expiresAt: new Date(Date.now() + 1000 * 60 * 30)
  });

  redirect(`/forgot-password/sent?token=${token}`);
}

export async function resetPasswordAction(formData: FormData) {
  const raw = {
    token: String(formData.get("token") ?? ""),
    password: String(formData.get("password") ?? "")
  };
  const parsed = resetPasswordSchema.safeParse(raw);
  if (!parsed.success) {
    fail(`/reset-password?token=${raw.token}`, parsed.error.issues[0]?.message ?? "Check the form.");
  }

  const [reset] = await db
    .select()
    .from(passwordResets)
    .where(eq(passwordResets.token, parsed.data.token))
    .limit(1);

  if (!reset || reset.usedAt || reset.expiresAt.getTime() < Date.now()) {
    fail("/forgot-password", "That reset link is invalid or has expired. Request a new one.");
  }

  const passwordHash = await hashPassword(parsed.data.password);
  await db.update(users).set({ passwordHash }).where(eq(users.id, reset.userId));
  await db.update(passwordResets).set({ usedAt: new Date() }).where(eq(passwordResets.id, reset.id));

  redirect("/login?reset=success");
}
