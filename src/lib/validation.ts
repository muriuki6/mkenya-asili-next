import { z } from "zod";
import { HANDLE_PATTERN, RESERVED_HANDLES, normalizePhone } from "./profile-meta";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name").max(100),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(8, "Use at least 8 characters").max(100)
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(1, "Enter your password")
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email")
});

export const resetPasswordSchema = z.object({
  token: z.string().min(10),
  password: z.string().min(8, "Use at least 8 characters").max(100)
});

export const profileSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name").max(100)
});

const optionalText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} must be ${max} characters or fewer`)
    // eslint-disable-next-line no-control-regex
    .transform((v) => v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, ""))
    .transform((v) => (v === "" ? null : v));

const socialHandle = (label: string) =>
  z
    .string()
    .trim()
    .transform((v) => v.replace(/^@/, ""))
    .refine((v) => v === "" || /^[A-Za-z0-9._]{1,30}$/.test(v), `${label}: use letters, numbers, dots or underscores`)
    .transform((v) => (v === "" ? null : v));

/** Everything the settings form can change. Email and role are never in here. */
export const profileUpdateSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name").max(100),
  displayName: optionalText(60, "Display name"),
  handle: z
    .string()
    .trim()
    .toLowerCase()
    .refine(
      (v) => v === "" || (HANDLE_PATTERN.test(v) && !RESERVED_HANDLES.has(v)),
      "Handles are 3 to 30 characters: lowercase letters, numbers and hyphens, and not a reserved word"
    )
    .transform((v) => (v === "" ? null : v)),
  bio: optionalText(280, "Your story"),
  location: optionalText(80, "Place"),
  county: optionalText(60, "County"),
  phone: z
    .string()
    .trim()
    .transform((v, ctx) => {
      if (v === "") return null;
      const n = normalizePhone(v);
      if (!n) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Enter a valid phone number, e.g. 0712 345 678 or +254712345678" });
        return z.NEVER;
      }
      return n;
    }),
  socialInstagram: socialHandle("Instagram"),
  socialX: socialHandle("X"),
  socialTikTok: socialHandle("TikTok"),
  socialWebsite: z
    .string()
    .trim()
    .max(200, "Website must be 200 characters or fewer")
    .transform((v) => (v === "" ? "" : /^https?:\/\//i.test(v) ? v : `https://${v}`))
    .refine((v) => {
      if (v === "") return true;
      try {
        return ["http:", "https:"].includes(new URL(v).protocol);
      } catch {
        return false;
      }
    }, "Enter a valid website address")
    .transform((v) => (v === "" ? null : v)),
  preferredLanguage: z.enum(["en", "sw"]),
  preferredCurrency: z.enum(["USD", "KES"]),
  notifyEmail: z.boolean(),
  notifySms: z.boolean(),
  notifyOrderUpdates: z.boolean(),
  notifyStories: z.boolean(),
  notifyCircle: z.boolean(),
  showPublicPassport: z.boolean(),
  showBracelets: z.boolean(),
  showLocation: z.boolean()
});

export const passwordChangeSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password"),
    newPassword: z.string().min(8, "Use at least 8 characters").max(100)
  })
  .refine((v) => v.currentPassword !== v.newPassword, {
    message: "New password must be different",
    path: ["newPassword"]
  });

export const checkoutSchema = z.object({
  checkoutKey: z.string().uuid("Refresh checkout and try again"),
  shippingName: z.string().trim().min(2, "Enter the recipient's name"),
  shippingLine1: z.string().trim().min(3, "Enter a street address"),
  shippingCity: z.string().trim().min(2, "Enter a city"),
  shippingCounty: z.string().trim().min(2, "Enter a county"),
  shippingCountry: z.string().trim().min(2, "Enter a country"),
  customerPhone: z.string().trim().transform((raw, ctx) => {
    const value = normalizePhone(raw);
    if (!value) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Enter a valid phone number, e.g. 0712 345 678" });
      return z.NEVER;
    }
    return value;
  }),
  shippingInstructions: z.string().trim().max(500, "Delivery instructions must be 500 characters or fewer"),
  currency: z.enum(["USD", "KES"])
});

export const communitySchema = z.object({
  name: z.string().trim().min(2).max(80),
  county: z.string().trim().min(2).max(80),
  status: z.enum(["ACTIVE", "FUTURE"]),
  summary: z.string().trim().min(5).max(200),
  description: z.string().trim().min(10).max(2000),
  lat: z.coerce.number().min(-90).max(90),
  lon: z.coerce.number().min(-180).max(180)
});

export const artisanSchema = z.object({
  communityId: z.string().min(1, "Choose a community"),
  name: z.string().trim().min(2).max(100),
  origin: z.string().trim().min(2).max(150),
  bio: z.string().trim().min(10).max(2000),
  craftHistory: z.string().trim().min(10).max(2000),
  specialization: z.string().trim().min(2).max(150),
  yearsActive: z.coerce.number().int().min(0).max(100),
  piecesMade: z.coerce.number().int().min(0),
  countriesReached: z.coerce.number().int().min(0),
  quote: z.string().trim().min(5).max(600)
});

export const designSchema = z.object({
  name: z.string().trim().min(2).max(100),
  communityId: z.string().min(1, "Choose a community"),
  artisanId: z.string().min(1, "Choose an artisan"),
  story: z.string().trim().min(10).max(2000),
  designInspiration: z.string().trim().min(10).max(2000),
  dailyLifeContext: z.string().trim().min(10).max(2000),
  symbolicPatterns: z.string().trim().min(10).max(2000),
  livingTradition: z.string().trim().min(10).max(2000),
  colors: z.string().trim().min(2).max(100),
  category: z.string().trim().min(2).max(60)
});

export const braceletSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{3,12}$/, "Use letters and numbers only, e.g. MB009"),
  designId: z.string().min(1, "Choose a design"),
  artisanId: z.string().min(1, "Choose an artisan"),
  communityId: z.string().min(1, "Choose a community"),
  collection: z.string().trim().min(2).max(100),
  editionNumber: z.coerce.number().int().min(1),
  editionSize: z.coerce.number().int().min(1),
  priceUSD: z.coerce.number().positive(),
  status: z.enum(["IN_STOCK", "SOLD", "ACTIVATED"])
});

export const impactInitiativeSchema = z.object({
  communityId: z.string().min(1, "Choose a community"),
  title: z.string().trim().min(3).max(150),
  description: z.string().trim().min(10).max(1000),
  partner: z.string().trim().min(2).max(150),
  status: z.enum(["PLANNING", "ACTIVE", "COMPLETE"]),
  targetDate: z.string().min(1, "Choose a date"),
  amountUSD: z.coerce.number().min(0)
});

export const userRoleSchema = z.object({
  role: z.enum(["CUSTOMER", "ARTISAN", "ADMIN"])
});

export const MEMBER_ROLES = ["MEMBER", "LEADER", "MODERATOR"] as const;

/**
 * A person recorded within a community.
 *
 * There is deliberately no `consentGiven` field here. Consent is a claim about a
 * named person — that they agreed to be identified — and it is not something
 * that arrives as part of an edit form, where a single submit could create a
 * person and assert their consent in one unremarkable step. It is recorded by
 * `setMemberConsent`, on its own, with its own audit entry. See
 * `src/lib/admin/members.ts`.
 */
export const memberSchema = z.object({
  communityId: z.string().min(1, "Choose a community"),
  name: z.string().trim().min(2, "Enter the person's name").max(100),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  role: z.enum(MEMBER_ROLES),
  bio: z.string().trim().max(600).optional().or(z.literal(""))
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type CheckoutInput = z.infer<typeof checkoutSchema>;
