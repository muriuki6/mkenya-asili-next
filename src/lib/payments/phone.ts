/**
 * Normalise a Kenyan mobile number to the international form Daraja wants
 * (`2547XXXXXXXX` / `2541XXXXXXXX`, no plus sign). Returns null if it is not a
 * valid Kenyan mobile number — callers must refuse, never guess.
 */
export function normaliseKenyanMsisdn(input: string): string | null {
  const digits = input.replace(/[\s\-().]/g, "").replace(/^\+/, "");
  if (!/^\d+$/.test(digits)) return null;
  let n: string;
  if (/^0[17]\d{8}$/.test(digits)) n = `254${digits.slice(1)}`;
  else if (/^[17]\d{8}$/.test(digits)) n = `254${digits}`;
  else if (/^254[17]\d{8}$/.test(digits)) n = digits;
  else if (/^00254[17]\d{8}$/.test(digits)) n = digits.slice(2);
  else return null;
  return n;
}

/** For logs and the admin: 2547••••1234. Full numbers are not written to logs. */
export function maskMsisdn(msisdn: string): string {
  return msisdn.length < 8 ? "••••" : `${msisdn.slice(0, 4)}••••${msisdn.slice(-4)}`;
}
