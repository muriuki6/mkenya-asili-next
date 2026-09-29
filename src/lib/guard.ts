import "server-only";
import { redirect } from "next/navigation";
import { getCurrentUser, type CurrentUser } from "@/lib/auth";

/** Requires any logged-in user; redirects to /login (with a return path) otherwise. */
export async function requireUser(returnTo?: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) {
    const qs = returnTo ? `?next=${encodeURIComponent(returnTo)}` : "";
    redirect(`/login${qs}`);
  }
  return user;
}

/** Requires a logged-in user with one of the given roles; redirects to / otherwise. */
export async function requireRole(
  roles: CurrentUser["role"][],
  returnTo?: string
): Promise<CurrentUser> {
  const user = await requireUser(returnTo);
  if (!roles.includes(user.role)) {
    redirect("/");
  }
  return user;
}
