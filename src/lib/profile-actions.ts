"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, ne } from "drizzle-orm";
import { db } from "@/db/client";
import { users } from "@/db/schema";
import { profileUpdateSchema, passwordChangeSchema } from "@/lib/validation";
import { readAvatarDataUrl } from "@/lib/avatar";
import { getCurrentSessionId, getCurrentUser, hashPassword, revokeSessions, verifyPassword } from "@/lib/auth";
import { rateLimit, waitText } from "@/lib/rate-limit";
import { passwordChangedEmail, sendMail } from "@/lib/mailer";

const bool = (fd: FormData, key: string) => fd.get(key) === "on";
const text = (fd: FormData, key: string) => String(fd.get(key) ?? "");

function back(error: string): never {
  redirect(`/account/settings?error=${encodeURIComponent(error)}`);
}

export async function updateProfileAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const parsed = profileUpdateSchema.safeParse({
    name: text(formData, "name"),
    displayName: text(formData, "displayName"),
    handle: text(formData, "handle"),
    bio: text(formData, "bio"),
    location: text(formData, "location"),
    county: text(formData, "county"),
    phone: text(formData, "phone"),
    socialInstagram: text(formData, "socialInstagram"),
    socialX: text(formData, "socialX"),
    socialTikTok: text(formData, "socialTikTok"),
    socialWebsite: text(formData, "socialWebsite"),
    preferredLanguage: text(formData, "preferredLanguage") || "en",
    preferredCurrency: text(formData, "preferredCurrency") || "USD",
    notifyEmail: bool(formData, "notifyEmail"),
    notifySms: bool(formData, "notifySms"),
    notifyOrderUpdates: bool(formData, "notifyOrderUpdates"),
    notifyStories: bool(formData, "notifyStories"),
    notifyCircle: bool(formData, "notifyCircle"),
    showPublicPassport: bool(formData, "showPublicPassport"),
    showBracelets: bool(formData, "showBracelets"),
    showLocation: bool(formData, "showLocation")
  });
  if (!parsed.success) back(parsed.error.issues[0]?.message ?? "Check the form and try again.");
  const data = parsed.data;

  // A public passport needs an address to live at.
  if (data.showPublicPassport && !data.handle) {
    back("Choose a handle before turning on your public passport.");
  }

  if (data.handle) {
    const [taken] = await db
      .select({ id: users.id })
      .from(users)
      .where(and(eq(users.handle, data.handle), ne(users.id, user.id)))
      .limit(1);
    if (taken) back("That handle is already taken. Try another.");
  }

  // Photo: undefined leaves it alone, null removes it, a data URL replaces it.
  let avatarUrl: string | null | undefined;
  const avatarData = text(formData, "avatarData");
  if (text(formData, "removeAvatar") === "1") {
    avatarUrl = null;
  } else if (avatarData) {
    const check = readAvatarDataUrl(avatarData);
    if (!check.ok) back(check.error);
    avatarUrl = avatarData;
  }

  try {
    await db
      .update(users)
      .set({
        ...data,
        ...(avatarUrl !== undefined ? { avatarUrl } : {}),
        updatedAt: new Date()
      })
      .where(eq(users.id, user.id));
  } catch (err) {
    // Two people saving the same handle at once: the unique index decides.
    if (String(err).includes("UNIQUE")) back("That handle is already taken. Try another.");
    throw err;
  }

  revalidatePath("/", "layout");
  redirect("/account/settings?success=profile");
}

export async function changePasswordAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const parsed = passwordChangeSchema.safeParse({
    currentPassword: String(formData.get("currentPassword") ?? ""),
    newPassword: String(formData.get("newPassword") ?? "")
  });
  if (!parsed.success) {
    redirect(`/account/settings?error=${encodeURIComponent(parsed.error.issues[0]?.message ?? "Check the form.")}`);
  }

  // Someone with a stolen session could otherwise guess the current password without limit.
  const limited = rateLimit(`pwchange:${user.id}`, 8, 15 * 60_000);
  if (!limited.ok) {
    redirect(`/account/settings?error=${encodeURIComponent(`Too many attempts. Try again in ${waitText(limited.retryAfterSec)}.`)}`);
  }

  const [row] = await db.select().from(users).where(eq(users.id, user.id)).limit(1);
  const valid = row ? await verifyPassword(parsed.data.currentPassword, row.passwordHash) : false;
  if (!valid) {
    redirect(`/account/settings?error=${encodeURIComponent("Your current password is incorrect.")}`);
  }

  const passwordHash = await hashPassword(parsed.data.newPassword);
  await db.update(users).set({ passwordHash }).where(eq(users.id, user.id));
  // Every other device is signed out; this one stays.
  await revokeSessions(user.id, await getCurrentSessionId());
  void sendMail({ to: user.email, ...passwordChangedEmail({ name: user.name }) }).catch(() => undefined);
  redirect("/account/settings?success=password");
}
