import crypto from "node:crypto";

/** Only the hash of a reset token is stored, so a copy of the table cannot be used to reset anyone's password. */
export function hashResetToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

/** A fresh, unguessable token: 256 bits, URL-safe. It is emailed and never stored. */
export function newResetToken(): string {
  return crypto.randomBytes(32).toString("base64url");
}
