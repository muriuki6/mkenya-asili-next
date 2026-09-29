import "server-only";
import { cookies } from "next/headers";

export const CART_COOKIE = "ma_cart";
const CART_MAX_AGE = 60 * 60 * 24 * 30;

export function readCartIds(): string[] {
  const raw = cookies().get(CART_COOKIE)?.value;
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed.filter((x) => typeof x === "string");
    return [];
  } catch {
    return [];
  }
}

export function writeCartIds(ids: string[]) {
  cookies().set(CART_COOKIE, JSON.stringify(Array.from(new Set(ids))), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: CART_MAX_AGE
  });
}
