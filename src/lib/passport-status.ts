/**
 * What the passport can honestly say about a piece.
 *
 * The only thing the system knows is whether a record with this code exists
 * and where it is in its life. A tap opens a link, and a link can be copied, so
 * none of these claim the physical object is genuine on their own, and there is
 * no "verified" or "authentic" state because nothing here performs a
 * cryptographic check. There is also no "revoked" state yet: that needs a
 * stored flag on the piece, which is a schema change to be approved separately.
 */
export type PieceStatus = "IN_STOCK" | "SOLD" | "ACTIVATED";

export function recordStatus(status: PieceStatus) {
  if (status === "ACTIVATED") {
    return {
      label: "Registered · Activated",
      detail: "This piece is on the Mkenya Asili record and its owner has activated it."
    };
  }
  if (status === "SOLD") {
    return {
      label: "Registered · Awaiting first tap",
      detail: "This piece is on the Mkenya Asili record. It has been sold and is waiting to be activated by its owner."
    };
  }
  return {
    label: "Registered · Available",
    detail: "This piece is on the Mkenya Asili record and has not been sold yet."
  };
}

export const LINK_LIMIT_NOTE =
  "A tap opens this page by link, and links can be copied. This page confirms that the record exists; compare the ID with the one on your order confirmation or certificate.";

export function passportPath(code: string) {
  return `/story/${code}`;
}

/** Codes are short alphanumerics (MB001, MA-0042). Anything else never reaches the database. */
export const CODE_PATTERN = /^[A-Za-z0-9-]{2,40}$/;

/**
 * Journey steps are stored with the city they happened in ("Worn in Nairobi"),
 * and for a sold piece that city is the buyer's. Anyone who is not the owner
 * sees only the step ("Worn"); the maker's own step ("Made in Kajiado") is
 * public by nature and stays as written.
 */
export function publicJourneyLabel(label: string): string {
  if (/^made in /i.test(label)) return label;
  return label.replace(/\s+in\s+.+$/i, "").trim() || label;
}
