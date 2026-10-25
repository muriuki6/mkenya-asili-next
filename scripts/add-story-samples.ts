/* eslint-disable no-console */
/**
 * Adds the sample story content for ONE piece (MB001, "Warrior's Pride") so a
 * database that already exists can show the full story pages without a reset.
 *
 *   npm run story:sample
 *
 * What it writes, and only where nothing is there yet:
 *   - one photograph in MB001's design gallery (public/img/story/warriors-pride.jpg)
 *   - the story row for MB001: artisan photo, techniques, colour meanings,
 *     and the culture "Pattern & Meaning" card, using the wording in the prototype
 *
 * It never overwrites text an administrator wrote, never touches another piece,
 * and is safe to run twice. The photographs and wording are the prototype's
 * samples: replace them in Admin > Story pages with the real artisan's own.
 */
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { eq } from "drizzle-orm";
import { readFileSync } from "fs";
import path from "path";
import * as schema from "../src/db/schema";

const { bracelets, designImages, storyContent } = schema;
const dbUrl = process.env.DATABASE_URL ?? "file:./dev.db";
const client = createClient({ url: dbUrl, authToken: process.env.DATABASE_AUTH_TOKEN || undefined });
const db = drizzle(client, { schema });

const SAMPLE = {
  artisanPhotoUrl: "/img/story/naisula-sankei.jpg",
  techniques: [
    "Traditional wire-strung seed beading",
    "Maasai geometric pattern sequencing",
    "Multi-strand tension weaving",
    "Natural dye preparation"
  ].join("\n"),
  colourMeanings: [
    "Red: Represents bravery, strength, and unity. Red is the colour of the Maasai warrior and symbolises the blood that binds the community together.",
    "Blue: Symbolises the sky and water, representing energy, sustenance, and the divine. Blue is associated with God's provision.",
    "White: Represents purity, health, and peace. White is the colour of cow's milk, a sacred and life-giving resource."
  ].join("\n"),
  culturePatterns:
    "The repeating diamond motif represents the four cardinal directions, reflecting the Maasai belief that a warrior must be ready to protect from all sides. Alternating stripes signify the balance between courage and wisdom."
};

async function main() {
  const [piece] = await db
    .select({ id: bracelets.id, designId: bracelets.designId, code: bracelets.code })
    .from(bracelets)
    .where(eq(bracelets.code, "MB001"))
    .limit(1);
  if (!piece) {
    console.log("No piece MB001 in this database, nothing to add.");
    return;
  }

  // 1. A photograph for the design, only if it has none.
  const existing = await db.select({ id: designImages.id }).from(designImages).where(eq(designImages.designId, piece.designId)).limit(1);
  if (existing.length === 0) {
    const dir = path.resolve(process.cwd(), "public/img/story");
    const full = readFileSync(path.join(dir, "warriors-pride.jpg")).toString("base64");
    const thumb = readFileSync(path.join(dir, "warriors-pride-thumb.jpg")).toString("base64");
    await db.insert(designImages).values({
      designId: piece.designId,
      mime: "image/jpeg",
      data: full,
      thumb,
      width: 1156,
      height: 867,
      alt: "Maasai beadwork bracelets and a beaded gourd, worn with red cloth",
      position: 0
    });
    console.log("Added the design photograph.");
  } else {
    console.log("The design already has photographs, left as they are.");
  }

  // 2. The story row: fill blanks only.
  const [row] = await db.select().from(storyContent).where(eq(storyContent.braceletId, piece.id)).limit(1);
  if (!row) {
    await db.insert(storyContent).values({ braceletId: piece.id, ...SAMPLE, updatedBy: "sample script" });
    console.log("Created the story row for MB001.");
  } else {
    const fill: Record<string, string> = {};
    for (const [k, v] of Object.entries(SAMPLE)) if (!(row as Record<string, unknown>)[k]) fill[k] = v;
    if (Object.keys(fill).length) {
      await db.update(storyContent).set(fill).where(eq(storyContent.braceletId, piece.id));
      console.log(`Filled blank fields only: ${Object.keys(fill).join(", ")}.`);
    } else {
      console.log("Story row already complete, nothing changed.");
    }
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => client.close());
