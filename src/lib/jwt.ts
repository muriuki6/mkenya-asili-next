import { SignJWT, jwtVerify } from "jose";

// This module only uses Web Crypto (via `jose`), so it is safe to import
// from both Next.js Middleware (Edge runtime) and normal server code.

function secretKey() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error(
      "JWT_SECRET is missing or too short. Set a long random value in .env"
    );
  }
  return new TextEncoder().encode(secret);
}

export type SessionPayload = {
  sub: string; // user id
  sid: string; // session row id, so it can be revoked server-side
  role: "CUSTOMER" | "ARTISAN" | "ADMIN";
};

export async function signSessionToken(
  payload: SessionPayload,
  expiresInSeconds: number
): Promise<string> {
  return new SignJWT({ role: payload.role, sid: payload.sid })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + expiresInSeconds)
    .sign(secretKey());
}

export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey());
    if (
      typeof payload.sub !== "string" ||
      typeof payload.sid !== "string" ||
      typeof payload.role !== "string"
    ) {
      return null;
    }
    return {
      sub: payload.sub,
      sid: payload.sid,
      role: payload.role as SessionPayload["role"]
    };
  } catch {
    return null;
  }
}
