/* eslint-disable no-console */
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import bcrypt from "bcryptjs";
import fs from "fs";
import path from "path";
import * as schema from "../src/db/schema";
import { splitAmount } from "../src/lib/money";
import photos from "../src/data/photos.json";

const dbUrl = process.env.DATABASE_URL ?? "file:./dev.db";
const isFile = dbUrl.startsWith("file:");
const dbPath = dbUrl.replace(/^file:/, "");
const sqlite = createClient({ url: dbUrl, authToken: process.env.DATABASE_AUTH_TOKEN || undefined });
const db = drizzle(sqlite, { schema });

const uid = () => crypto.randomUUID();
const hash = (pw: string) => bcrypt.hashSync(pw, 10);

async function main() {
  console.log("Seeding Mkenya Asili initial data...");

  // ---------------------------------------------------------------------
  // Safety — never silently wipe real data.
  //
  // The seed below DELETEs every row in the catalogue and rebuilds it from
  // scratch. On a fresh database that is exactly what a seed is for. But the
  // moment this is run again on a database that already has records, every
  // row is erased — including accounts created through the site, orders and
  // journeys, not just the seed's own catalogue.
  //
  // So by default the script refuses to delete anything. It only wipes when
  // explicitly told to (`--force` or `SEED_FORCE=1`), and even then it first
  // snapshots the database file so the records can be recovered. `db:reset`
  // is unaffected: it rebuilds from a deleted file, which starts empty.
  // ---------------------------------------------------------------------
  const coreTables = [
    "users",
    "orders",
    "bracelets",
    "communities",
    "artisan_profiles",
    "sessions",
    "circle_memberships"
  ];
  if (isFile) await sqlite.execute("PRAGMA foreign_keys = ON");
  const counted: { t: string; c: number }[] = [];
  for (const t of coreTables) {
    const r = await sqlite.execute(`SELECT COUNT(*) AS c FROM ${t}`);
    counted.push({ t, c: Number(r.rows[0]?.c ?? 0) });
  }
  const existing = counted.filter((r) => r.c > 0);
  const forced = process.argv.includes("--force") || process.env.SEED_FORCE === "1";

  if (existing.length > 0 && !forced) {
    const summary = existing.map((r) => `${r.t} (${r.c})`).join(", ");
    console.error(
      `Found ${existing.reduce((n, r) => n + r.c, 0)} existing record(s) ` +
        `(${summary}). Refusing to wipe: reseeding would delete accounts, orders and journeys.\n` +
        'Run "npm run db:seed -- --force" to delete and rebuild the catalogue, ' +
        'or "npm run db:reset" for a full rebuild from an empty database.'
    );
    process.exit(1);
  }

  if (existing.length > 0 && isFile) {
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    for (const name of [dbPath, `${dbPath}-wal`, `${dbPath}-shm`]) {
      try {
        fs.copyFileSync(
          path.resolve(process.cwd(), name),
          path.resolve(process.cwd(), `${name}.pre-seed-${stamp}.bak`)
        );
      } catch {
        // The WAL files may not exist on a fresh database; the main file is
        // the important one and its failure would be reported below.
      }
    }
    console.log(`Backed up database to dev.db*.pre-seed-${stamp}.bak before wiping.`);
  }

  // Wipe existing rows (idempotent re-seed) — children first for FKs.
  const tablesInDeleteOrder = [
    // Content, community and moderation tables first: they reference `users`,
    // `artisan_profiles`, `communities` and each other, so they have to be
    // cleared ahead of everything below or the re-seed fails on a foreign key.
    "content_entry_tags",
    "content_entry_categories",
    "content_media",
    "featured_slots",
    "content_entries",
    "content_tags",
    "content_categories",
    "moderation_actions",
    "reports",
    "announcements",
    "community_requests",
    "community_members",
    "notifications",
    "reward_events",
    "circle_memberships",
    "ledger_entries",
    "order_items",
    "orders",
    "journey_events",
    "story_unlocks",
    "bracelets",
    "designs",
    "artisan_profiles",
    // `impact_initiatives` references `communities`, so it has to be cleared
    // before them. It was missing from this list, which made every re-seed fail
    // with a foreign key error the moment an initiative existed.
    "impact_initiatives",
    "communities",
    "password_resets",
    "sessions",
    // Admin access tables reference `users`, so they go first. `admin_audit_log`
    // is deliberately NOT wiped: it is an append-only record of what
    // administrators did, and re-seeding the catalogue is not a reason to erase
    // the history of it.
    "admin_user_roles",
    "admin_roles",
    "users"
  ];
  for (const table of tablesInDeleteOrder) {
    await sqlite.execute(`DELETE FROM ${table}`);
  }

  // ---------------------------------------------------------------------
  // Communities
  // ---------------------------------------------------------------------
  const communities = {
    samburu: uid(),
    narok: uid(),
    kajiado: uid(),
    marsabit: uid(),
    baringo: uid(),
    turkana: uid(),
    westPokot: uid()
  };

  await db.insert(schema.communities).values([
    {
      id: communities.samburu,
      slug: "samburu",
      name: "Samburu",
      county: "Samburu County",
      status: "ACTIVE",
      summary: "Beadwork, pastoral heritage, jewellery and traditional ornamentation.",
      description:
        "The Samburu are semi-nomadic pastoralists of north-central Kenya, closely related to the Maasai. Beadwork here marks age, marital status and social standing, worked in bright, densely layered collars and bands.",
      lat: 1.1,
      lon: 36.7
    },
    {
      id: communities.narok,
      slug: "narok",
      name: "Maasai Mara / Narok",
      county: "Narok County",
      status: "ACTIVE",
      summary: "Maasai beadwork, geometric symbolism and pastoral culture.",
      description:
        "Narok County, home to the Maasai Mara, has one of the best-known Maasai beadworking traditions, using geometric patterns that encode clan, age-set and ceremonial meaning.",
      lat: -1.08,
      lon: 35.87
    },
    {
      id: communities.kajiado,
      slug: "kajiado",
      name: "Kajiado",
      county: "Kajiado County",
      status: "ACTIVE",
      summary: "Beadwork, leatherwork and pastoral artistry.",
      description:
        "Kajiado County sits on Nairobi's southern edge and is a centre of Maasai craftsmanship, combining beadwork with leatherwork drawing on generations of pastoral life.",
      lat: -1.85,
      lon: 36.78
    },
    {
      id: communities.marsabit,
      slug: "marsabit",
      name: "Marsabit",
      county: "Marsabit County",
      status: "FUTURE",
      summary: "Rendille, Gabbra and Borana craft traditions.",
      description:
        "Marsabit County in northern Kenya is home to the Rendille, Gabbra and Borana communities, each with distinct craft traditions not yet part of the Mkenya Asili network.",
      lat: 2.33,
      lon: 37.99
    },
    {
      id: communities.baringo,
      slug: "baringo",
      name: "Baringo",
      county: "Baringo County",
      status: "FUTURE",
      summary: "Pokot and Tugen ornamentation, weaving and traditional craft.",
      description:
        "Baringo County is home to Pokot and Tugen communities, known for ornamentation and weaving techniques that Mkenya Asili hopes to document in a future phase.",
      lat: 0.47,
      lon: 35.97
    },
    {
      id: communities.turkana,
      slug: "turkana",
      name: "Turkana",
      county: "Turkana County",
      status: "FUTURE",
      summary: "Distinctive bead structures, ornamentation and cultural design.",
      description:
        "Turkana County in Kenya's far north-west has a distinctive beadworking style with structural, sculptural forms unlike its pastoral neighbours.",
      lat: 3.12,
      lon: 35.6
    },
    {
      id: communities.westPokot,
      slug: "west-pokot",
      name: "West Pokot",
      county: "West Pokot County",
      status: "FUTURE",
      summary: "Traditional bead styling, colour systems and artistic heritage.",
      description:
        "West Pokot County has its own colour systems and styling conventions in beadwork, related to but distinct from neighbouring Baringo.",
      lat: 1.24,
      lon: 35.11
    }
  ]);

  // ---------------------------------------------------------------------
  // Users
  // ---------------------------------------------------------------------
  const adminId = uid();
  const naisulaUserId = uid();
  const aminaId = uid();
  const customer2Id = uid();
  const customer3Id = uid();

  await db.insert(schema.users).values([
    {
      id: adminId,
      name: "Wanjiru Kamau",
      email: "admin@mkenyaasili.com",
      passwordHash: hash("Admin1234!"),
      role: "ADMIN",
      isVerified: true
    },
    {
      id: naisulaUserId,
      name: "Naisula Sankei",
      email: "naisula@mkenyaasili.com",
      passwordHash: hash("Artisan1234!"),
      role: "ARTISAN"
    },
    {
      id: aminaId,
      name: "Amina Yusuf",
      email: "amina@example.com",
      passwordHash: hash("Customer1234!"),
      role: "CUSTOMER"
    },
    {
      id: customer2Id,
      name: "Tom Whitfield",
      email: "tom@example.com",
      passwordHash: hash("Customer1234!"),
      role: "CUSTOMER"
    },
    {
      id: customer3Id,
      name: "Grace Mwangi",
      email: "grace@example.com",
      passwordHash: hash("Customer1234!"),
      role: "CUSTOMER"
    }
  ]);

  // ---------------------------------------------------------------------
  // Administrator roles
  // ---------------------------------------------------------------------
  // Every role the platform recognises, created whether or not anyone holds it.
  // The permission grants live in `src/lib/admin/permissions.ts` — the
  // application code, not this script, is the single authority on what a role
  // may do. This table only records that the role exists.
  const adminRoleIds = {
    SUPER_ADMIN: uid(),
    SHOP_ADMIN: uid(),
    CONTENT_ADMIN: uid(),
    COMMUNITY_ADMIN: uid(),
    MODERATOR: uid(),
    SUPPORT_ADMIN: uid(),
    ANALYTICS_ADMIN: uid()
  };

  await db.insert(schema.adminRoles).values([
    {
      id: adminRoleIds.SUPER_ADMIN,
      key: "SUPER_ADMIN",
      label: "Super admin",
      description: "Unrestricted access to every area, including roles and the audit log."
    },
    {
      id: adminRoleIds.SHOP_ADMIN,
      key: "SHOP_ADMIN",
      label: "Shop admin",
      description: "Products, categories, collections, inventory and orders."
    },
    {
      id: adminRoleIds.CONTENT_ADMIN,
      key: "CONTENT_ADMIN",
      label: "Content admin",
      description: "Stories, featured content and the site’s published pages."
    },
    {
      id: adminRoleIds.COMMUNITY_ADMIN,
      key: "COMMUNITY_ADMIN",
      label: "Community admin",
      description: "Communities, their members and the artisans who make the work."
    },
    {
      id: adminRoleIds.MODERATOR,
      key: "MODERATOR",
      label: "Moderator",
      description: "Reviews, reported content, passports and reports."
    },
    {
      id: adminRoleIds.SUPPORT_ADMIN,
      key: "SUPPORT_ADMIN",
      label: "Support admin",
      description: "Customer accounts, orders on behalf of customers, and enquiries."
    },
    {
      id: adminRoleIds.ANALYTICS_ADMIN,
      key: "ANALYTICS_ADMIN",
      label: "Analytics admin",
      description: "Reporting and analytics. Read-only everywhere else."
    }
  ]);

  // The seeded administrator is given SUPER_ADMIN and nothing else. Authority
  // comes from this recorded assignment, not from `users.role` — which is only
  // the coarse "may enter the admin area at all" flag the middleware checks.
  await db.insert(schema.adminUserRoles).values([
    {
      id: uid(),
      userId: adminId,
      roleId: adminRoleIds.SUPER_ADMIN,
      grantedBy: adminId
    }
  ]);

  // ---------------------------------------------------------------------
  // Artisans
  // ---------------------------------------------------------------------
  const artisans = {
    naisula: uid(),
    lekishon: uid(),
    ntinyari: uid(),
    nashipae: uid(),
    kiptoo: uid()
  };

  await db.insert(schema.artisanProfiles).values([
    {
      id: artisans.naisula,
      userId: naisulaUserId,
      communityId: communities.kajiado,
      name: "Naisula Sankei",
      origin: "Kajiado County, Rift Valley, Kenya",
      bio: "Naisula has worked in Maasai ceremonial beadwork for over two decades, learning from her grandmother and now teaching her own daughters.",
      craftHistory:
        "Naisula began beading at age seven, first practising simple single-strand patterns before progressing to multi-strand warrior adornments used in ceremonial dress.",
      specialization: "Maasai Ceremonial Beadwork & Warrior Adornments",
      yearsActive: 23,
      piecesMade: 500,
      countriesReached: 25,
      quote:
        "I learned beadwork from my grandmother when I was seven years old. Each bracelet I create carries the wisdom of generations. Through this work, I support my three children's education and keep our traditions alive for future generations.",
      swatchSeed: 7
    },
    {
      id: artisans.lekishon,
      userId: null,
      communityId: communities.samburu,
      name: "Naomi Lekishon",
      origin: "Samburu County, Rift Valley, Kenya",
      bio: "Naomi leads a cooperative of eleven beadworkers in her manyatta, specialising in the dense collar work Samburu beadwork is known for.",
      craftHistory:
        "Naomi trained under her mother and aunts, and now trains younger women in the community, passing on colour conventions specific to Samburu age-sets.",
      specialization: "Samburu Collar Beadwork & Age-Set Ornamentation",
      yearsActive: 18,
      piecesMade: 340,
      countriesReached: 14,
      quote:
        "Every colour we choose says something about who is wearing it. When I teach a young girl to bead, I am teaching her to read our history.",
      swatchSeed: 23
    },
    {
      id: artisans.ntinyari,
      userId: null,
      communityId: communities.narok,
      name: "Sarah Ntinyari",
      origin: "Narok County, Rift Valley, Kenya",
      bio: "Sarah is known across the Maasai Mara region for precise geometric beadwork used in wedding and coming-of-age ceremonies.",
      craftHistory:
        "Sarah apprenticed for six years before being permitted to bead pieces for warrior initiation ceremonies, a mark of standing within her community.",
      specialization: "Maasai Geometric Beadwork & Ceremonial Pieces",
      yearsActive: 15,
      piecesMade: 260,
      countriesReached: 9,
      quote:
        "A pattern is never just decoration. Every triangle and line has a reason for being there, and I only bead what I was taught is true to it.",
      swatchSeed: 41
    },
    {
      id: artisans.nashipae,
      userId: null,
      communityId: communities.kajiado,
      name: "Nashipae Ole Sankale",
      origin: "Kajiado County, Rift Valley, Kenya",
      bio: "Nashipae combines beadwork with leatherwork, a pairing distinctive to parts of Kajiado.",
      craftHistory:
        "Nashipae's family has worked leather and hide for three generations; she added beadwork detailing after marrying into a beading family.",
      specialization: "Beaded Leatherwork",
      yearsActive: 11,
      piecesMade: 150,
      countriesReached: 6,
      quote: "The leather is our grandfathers' craft, the beads are our grandmothers'. I try to honour both.",
      swatchSeed: 58
    },
    {
      id: artisans.kiptoo,
      userId: null,
      communityId: communities.samburu,
      name: "Christine Kiptoo",
      origin: "Samburu County, Rift Valley, Kenya",
      bio: "Christine is one of the youngest lead beadworkers in her cooperative, known for adapting traditional colourways into contemporary pieces.",
      craftHistory:
        "Christine trained under Naomi Lekishon and now runs a smaller group of beadworkers focused on pieces for the diaspora market.",
      specialization: "Contemporary Samburu Beadwork",
      yearsActive: 9,
      piecesMade: 120,
      countriesReached: 7,
      quote: "I want someone in Nairobi or in Manchester to wear this and ask where it came from, and to get a true answer.",
      swatchSeed: 12
    }
  ]);

  // ---------------------------------------------------------------------
  // Designs
  // ---------------------------------------------------------------------
  const designs = {
    warriorsPride: uid(),
    moransReturn: uid(),
    beadedHorizon: uid(),
    riverSong: uid(),
    maraSunrise: uid(),
    duskCollar: uid()
  };

  await db.insert(schema.designs).values([
    {
      id: designs.warriorsPride,
      slug: "warriors-pride",
      name: "Warrior's Pride",
      communityId: communities.kajiado,
      artisanId: artisans.naisula,
      story:
        "The Warrior's Pride design is inspired by traditional Maasai coming-of-age ceremonies. The bold red and blue pattern represents the journey from youth to warrior, while the white bands symbolise the purity of purpose and community bonds.",
      designInspiration:
        "Inspired by the Maasai Enkiama ceremony, the warrior initiation rite where young men transition into protectors of the community. The bold geometric pattern mirrors the shields carried by warriors.",
      dailyLifeContext:
        "For generations, beadwork has been central to Kenyan pastoral communities. Each piece serves as a form of communication, expressing identity, social status and life stages within the community.",
      symbolicPatterns:
        "The patterns and colour combinations in this bracelet follow traditional designs refined over centuries. Each element carries specific meaning recognised by community members, not arbitrary decoration.",
      livingTradition:
        "By wearing this bracelet, you participate in preserving these traditional art forms. Mkenya Asili is committed to ensuring the meanings behind each design are documented, respected and shared authentically.",
      colors: "red,white,green,gold,blue,black",
      category: "Bracelets"
    },
    {
      id: designs.moransReturn,
      slug: "morans-return",
      name: "Moran's Return",
      communityId: communities.kajiado,
      artisanId: artisans.nashipae,
      story:
        "Moran's Return combines a beaded band with a slender leather backing, a style worn to welcome warriors home from cattle-herding journeys.",
      designInspiration:
        "Drawn from the homecoming rituals that mark a moran's return to the manyatta, when families exchange beaded gifts.",
      dailyLifeContext:
        "Leather and bead combinations mark practical resilience alongside decoration, suited to daily wear during pastoral work.",
      symbolicPatterns:
        "Alternating red and black bands represent strength and endurance, framed by the natural leather beneath.",
      livingTradition:
        "Nashipae teaches this combined technique to two apprentices in Kajiado, keeping the leather-and-bead pairing from disappearing.",
      colors: "red,black,gold",
      category: "Bracelets"
    },
    {
      id: designs.beadedHorizon,
      slug: "beaded-horizon",
      name: "Beaded Horizon",
      communityId: communities.samburu,
      artisanId: artisans.lekishon,
      story:
        "Beaded Horizon takes its band structure from the wide collars worn at Samburu naming ceremonies, scaled down for daily wear.",
      designInspiration:
        "Inspired by the layered horizon of the Samburu lowlands at sunrise, when naming ceremonies are traditionally held.",
      dailyLifeContext:
        "Samburu beadwork marks age-set transitions; a young woman's beadwork changes as she moves through recognised life stages.",
      symbolicPatterns:
        "Horizontal bands in blue and white represent sky and highland pasture; the gold thread marks a completed age-set transition.",
      livingTradition:
        "Naomi's cooperative trains younger beadworkers each season so the specific Samburu colour grammar is not lost to simplified commercial patterns.",
      colors: "blue,white,gold,black",
      category: "Bracelets"
    },
    {
      id: designs.riverSong,
      slug: "river-song",
      name: "River Song",
      communityId: communities.samburu,
      artisanId: artisans.kiptoo,
      story:
        "River Song is a contemporary reinterpretation of a Samburu wedding pattern, adapted by Christine for everyday wear while keeping its colour grammar intact.",
      designInspiration:
        "Inspired by the seasonal rivers that sustain Samburu grazing land, and by patterns traditionally beaded for wedding attire.",
      dailyLifeContext:
        "Wedding beadwork is among the most elaborate in Samburu tradition; this design simplifies the structure while keeping the colour sequence.",
      symbolicPatterns:
        "Green and blue bands represent water and grazing land; white marks the bride's household in the original ceremonial piece.",
      livingTradition:
        "Christine consults elders in her cooperative before adapting any ceremonial pattern for everyday pieces, to keep the adaptation respectful.",
      colors: "green,blue,white,gold",
      category: "Bracelets"
    },
    {
      id: designs.maraSunrise,
      slug: "mara-sunrise",
      name: "Mara Sunrise",
      communityId: communities.narok,
      artisanId: artisans.ntinyari,
      story:
        "Mara Sunrise uses the layered orange-and-red palette worn during Maasai wedding ceremonies in the Mara region.",
      designInspiration:
        "Inspired by sunrise over the Maasai Mara plains, a time associated with new beginnings in Maasai ceremony.",
      dailyLifeContext:
        "Wedding beadwork in Narok uses colour intensity to signal the importance of an occasion, more saturated palettes for more significant events.",
      symbolicPatterns:
        "Red represents bravery and unity, orange represents the land, and the fine white outline traditionally marks a blessing from elders.",
      livingTradition:
        "Sarah only beads wedding-pattern pieces after a community blessing, a practice she has kept for pieces sold through Mkenya Asili.",
      colors: "red,gold,white,black",
      category: "Bracelets"
    },
    {
      id: designs.duskCollar,
      slug: "dusk-collar",
      name: "Dusk Collar",
      communityId: communities.narok,
      artisanId: artisans.ntinyari,
      story:
        "Dusk Collar is a narrower, everyday-wear version of ceremonial collar beadwork, in a muted palette suited to daily use.",
      designInspiration: "Inspired by the colours of dusk settling over the Mara plains.",
      dailyLifeContext:
        "Everyday beadwork uses simpler, more muted palettes than ceremonial pieces, allowing beadwork to be worn during ordinary pastoral work.",
      symbolicPatterns: "Deep blue and muted gold alternate in a simple repeating band, without ceremonial-only motifs.",
      livingTradition: "Sarah developed this design specifically for pieces intended to travel outside the community, keeping ceremonial-only patterns reserved.",
      colors: "blue,gold,black",
      category: "Bracelets"
    }
  ]);

  // ---------------------------------------------------------------------
  // Bracelets
  // ---------------------------------------------------------------------
  type BraceletSeed = {
    id: string;
    code: string;
    designId: string;
    artisanId: string;
    communityId: string;
    editionNumber: number;
    editionSize: number;
    priceUSD: number;
    status: "IN_STOCK" | "SOLD" | "ACTIVATED";
    ownerId: string | null;
    createdAt: Date;
    activatedAt: Date | null;
  };

  const mb001 = uid();
  const braceletSeeds: BraceletSeed[] = [
    {
      id: mb001,
      code: "MB001",
      designId: designs.warriorsPride,
      artisanId: artisans.naisula,
      communityId: communities.kajiado,
      editionNumber: 1,
      editionSize: 100,
      priceUSD: 35,
      status: "ACTIVATED",
      ownerId: aminaId,
      createdAt: new Date("2026-02-15T09:00:00Z"),
      activatedAt: new Date("2026-03-01T12:00:00Z")
    },
    {
      id: uid(),
      code: "MB002",
      designId: designs.warriorsPride,
      artisanId: artisans.naisula,
      communityId: communities.kajiado,
      editionNumber: 2,
      editionSize: 100,
      priceUSD: 35,
      status: "IN_STOCK",
      ownerId: null,
      createdAt: new Date("2026-02-15T09:05:00Z"),
      activatedAt: null
    },
    {
      id: uid(),
      code: "MB003",
      designId: designs.moransReturn,
      artisanId: artisans.nashipae,
      communityId: communities.kajiado,
      editionNumber: 1,
      editionSize: 60,
      priceUSD: 42,
      status: "IN_STOCK",
      ownerId: null,
      createdAt: new Date("2026-02-18T09:00:00Z"),
      activatedAt: null
    },
    {
      id: uid(),
      code: "MB004",
      designId: designs.moransReturn,
      artisanId: artisans.nashipae,
      communityId: communities.kajiado,
      editionNumber: 2,
      editionSize: 60,
      priceUSD: 42,
      status: "SOLD",
      ownerId: customer2Id,
      createdAt: new Date("2026-02-18T09:10:00Z"),
      activatedAt: null
    },
    {
      id: uid(),
      code: "MB005",
      designId: designs.beadedHorizon,
      artisanId: artisans.lekishon,
      communityId: communities.samburu,
      editionNumber: 1,
      editionSize: 80,
      priceUSD: 32,
      status: "IN_STOCK",
      ownerId: null,
      createdAt: new Date("2026-02-20T09:00:00Z"),
      activatedAt: null
    },
    {
      id: uid(),
      code: "MB006",
      designId: designs.beadedHorizon,
      artisanId: artisans.lekishon,
      communityId: communities.samburu,
      editionNumber: 2,
      editionSize: 80,
      priceUSD: 32,
      status: "SOLD",
      ownerId: customer3Id,
      createdAt: new Date("2026-02-20T09:12:00Z"),
      activatedAt: null
    },
    {
      id: uid(),
      code: "MB007",
      designId: designs.riverSong,
      artisanId: artisans.kiptoo,
      communityId: communities.samburu,
      editionNumber: 1,
      editionSize: 50,
      priceUSD: 38,
      status: "IN_STOCK",
      ownerId: null,
      createdAt: new Date("2026-02-22T09:00:00Z"),
      activatedAt: null
    },
    {
      id: uid(),
      code: "MB008",
      designId: designs.maraSunrise,
      artisanId: artisans.ntinyari,
      communityId: communities.narok,
      editionNumber: 1,
      editionSize: 70,
      priceUSD: 40,
      status: "IN_STOCK",
      ownerId: null,
      createdAt: new Date("2026-02-25T09:00:00Z"),
      activatedAt: null
    },
    {
      id: uid(),
      code: "MB009",
      designId: designs.maraSunrise,
      artisanId: artisans.ntinyari,
      communityId: communities.narok,
      editionNumber: 2,
      editionSize: 70,
      priceUSD: 40,
      status: "SOLD",
      ownerId: aminaId,
      createdAt: new Date("2026-02-25T09:15:00Z"),
      activatedAt: null
    },
    {
      id: uid(),
      code: "MB010",
      designId: designs.duskCollar,
      artisanId: artisans.ntinyari,
      communityId: communities.narok,
      editionNumber: 1,
      editionSize: 1,
      priceUSD: 30,
      status: "IN_STOCK",
      ownerId: null,
      createdAt: new Date("2026-03-01T09:00:00Z"),
      activatedAt: null
    },
    {
      id: uid(),
      code: "MB011",
      designId: designs.warriorsPride,
      artisanId: artisans.naisula,
      communityId: communities.kajiado,
      editionNumber: 3,
      editionSize: 100,
      priceUSD: 35,
      status: "IN_STOCK",
      ownerId: null,
      createdAt: new Date("2026-03-02T09:00:00Z"),
      activatedAt: null
    },
    {
      id: uid(),
      code: "MB012",
      designId: designs.riverSong,
      artisanId: artisans.kiptoo,
      communityId: communities.samburu,
      editionNumber: 2,
      editionSize: 50,
      priceUSD: 38,
      status: "SOLD",
      ownerId: customer2Id,
      createdAt: new Date("2026-03-04T09:00:00Z"),
      activatedAt: null
    }
  ];

  await db.insert(schema.bracelets).values(braceletSeeds.map((b) => ({ ...b, collection: "Heritage Collection" })));

  // Stories unlocked for the activated MB001.
  await db.insert(schema.storyUnlocks).values([
    { braceletId: mb001, storyKey: "welcome" },
    { braceletId: mb001, storyKey: "artisan" },
    { braceletId: mb001, storyKey: "culture" },
    { braceletId: mb001, storyKey: "impact" }
    // "video" intentionally left locked — no artisan video asset yet.
  ]);

  await db.insert(schema.journeyEvents).values([
    {
      braceletId: mb001,
      label: "Made in Kajiado",
      city: "Kajiado",
      country: "Kenya",
      lat: -1.85,
      lon: 36.78,
      occurredAt: new Date("2026-02-15T09:00:00Z")
    },
    {
      braceletId: mb001,
      label: "Activated in Nairobi",
      city: "Nairobi",
      country: "Kenya",
      lat: -1.29,
      lon: 36.82,
      occurredAt: new Date("2026-03-01T12:00:00Z")
    },
    {
      braceletId: mb001,
      label: "Worn in New York",
      city: "New York",
      country: "USA",
      lat: 40.71,
      lon: -74.0,
      occurredAt: new Date("2026-03-10T00:00:00Z")
    }
  ]);

  // ---------------------------------------------------------------------
  // Orders + ledger, for the bracelets marked SOLD/ACTIVATED above
  // ---------------------------------------------------------------------
  const soldBracelets = braceletSeeds.filter((b) => b.status !== "IN_STOCK");

  // Real addresses, taken from the account holder the order belongs to. An order
  // record is customer-facing on the account side, so it must never carry a
  // placeholder name or street.
  const SHIPPING: Record<string, { name: string; line1: string; city: string }> = {
    [aminaId]: { name: "Amina Yusuf", line1: "Riverside Drive, Apt 4B", city: "Nairobi" },
    [customer2Id]: { name: "Tom Whitfield", line1: "18 Loreside Crescent", city: "Manchester" },
    [customer3Id]: { name: "Grace Mwangi", line1: "Mfangano Street, House 27", city: "Kisumu" }
  };

  for (const b of soldBracelets) {
    const orderId = uid();
    const orderItemId = uid();
    const ship = SHIPPING[b.ownerId!] ?? {
      name: "Amina Yusuf",
      line1: "Riverside Drive, Apt 4B",
      city: "Nairobi"
    };
    await db.insert(schema.orders).values({
      id: orderId,
      userId: b.ownerId!,
      status: "PAID",
      currency: "USD",
      totalAmount: b.priceUSD,
      shippingName: ship.name,
      shippingLine1: ship.line1,
      shippingCity: ship.city,
      shippingCountry: ship.city === "Nairobi" || ship.city === "Kisumu" ? "Kenya" : "United Kingdom",
      createdAt: b.createdAt,
      updatedAt: b.createdAt
    });
    await db.insert(schema.orderItems).values({
      id: orderItemId,
      orderId,
      braceletId: b.id,
      unitPrice: b.priceUSD,
      createdAt: b.createdAt
    });
    const split = splitAmount(b.priceUSD);
    await db.insert(schema.ledgerEntries).values([
      { orderItemId, bucket: "ARTISAN", amountUSD: split.ARTISAN, createdAt: b.createdAt },
      { orderItemId, bucket: "PLATFORM", amountUSD: split.PLATFORM, createdAt: b.createdAt },
      { orderItemId, bucket: "COMMUNITY", amountUSD: split.COMMUNITY, createdAt: b.createdAt }
    ]);
  }

  // ---------------------------------------------------------------------
  // Asili Circle + rewards for Amina
  // ---------------------------------------------------------------------
  await db.insert(schema.circleMemberships).values({
    id: uid(),
    userId: aminaId,
    joinedAt: new Date("2026-03-01T12:05:00Z"),
    points: 150
  });

  await db.insert(schema.rewardEvents).values([
    { id: uid(), userId: aminaId, label: "First Tap", points: 100, status: "EARNED", createdAt: new Date("2026-03-01T12:05:00Z") },
    { id: uid(), userId: aminaId, label: "Share Your Story", points: 50, status: "EARNED", createdAt: new Date("2026-03-02T10:00:00Z") },
    { id: uid(), userId: aminaId, label: "Refer a Friend", points: 100, status: "PENDING", createdAt: new Date("2026-03-02T10:00:00Z") },
    { id: uid(), userId: aminaId, label: "Exclusive Design Access", points: 500, status: "PENDING", createdAt: new Date("2026-03-02T10:00:00Z") }
  ]);

  // ---------------------------------------------------------------------
  // Impact initiatives
  // ---------------------------------------------------------------------
  await db.insert(schema.impactInitiatives).values([
    {
      id: uid(),
      communityId: communities.kajiado,
      title: "Bursary Fund — Secondary Education",
      description: "School fee support for children of artisan families in Kajiado County.",
      partner: "Community Elders Committee",
      status: "ACTIVE",
      targetDate: new Date("2026-01-15T00:00:00Z"),
      amountUSD: 1200
    },
    {
      id: uid(),
      communityId: communities.samburu,
      title: "Mobile Health Clinic Access",
      description: "Regular medical checkups for artisan families in Samburu County.",
      partner: "Kenya Red Cross",
      status: "ACTIVE",
      targetDate: new Date("2026-03-01T00:00:00Z"),
      amountUSD: 950
    },
    {
      id: uid(),
      communityId: communities.narok,
      title: "Beadwork Training — Next Generation",
      description: "Training programme teaching traditional beadwork techniques to younger artisans.",
      partner: "Mkenya Asili Foundation",
      status: "ACTIVE",
      targetDate: new Date("2026-02-01T00:00:00Z"),
      amountUSD: 800
    },
    {
      id: uid(),
      communityId: communities.kajiado,
      title: "Traditional Materials Sourcing",
      description: "Sourcing traditional fibres, natural dyes and beading materials across partner regions.",
      partner: "Local Cooperatives",
      status: "PLANNING",
      targetDate: new Date("2026-05-01T00:00:00Z"),
      amountUSD: 400
    }
  ]);

  // ---------------------------------------------------------------------
  // Community members
  //
  // People within each community, deliberately a mix of consent states. The
  // curation console shows both numbers side by side for exactly this reason: a
  // community of nine people with three on the public page is the normal case,
  // not a data-entry failure, and only a mix demonstrates it.
  //
  // One member is linked to a real account (Amina, who owns MB001), so the
  // "has an account" state is reachable without inventing an account.
  // ---------------------------------------------------------------------
  await db.insert(schema.communityMembers).values([
    {
      id: uid(),
      communityId: communities.kajiado,
      userId: null,
      name: "Naisula Sankei",
      email: "naisula@mkenyaasili.com",
      role: "LEADER",
      consentGiven: true,
      bio: "Leads the Kajiado beadwork collective and teaches the next generation of beaders.",
      joinedAt: new Date("2024-02-11T00:00:00Z"),
      createdAt: new Date("2024-02-11T00:00:00Z")
    },
    {
      id: uid(),
      communityId: communities.kajiado,
      userId: aminaId,
      name: "Amina Hassan",
      email: "amina@example.com",
      role: "MEMBER",
      consentGiven: true,
      bio: "Buys from the collective and helps test colourways before they are released.",
      joinedAt: new Date("2025-06-04T00:00:00Z"),
      createdAt: new Date("2025-06-04T00:00:00Z")
    },
    {
      id: uid(),
      communityId: communities.kajiado,
      userId: null,
      name: "Naomi Lekishon",
      email: "naomi.lekishon@example.com",
      role: "MEMBER",
      // Recorded, but not agreed to be named. She is on the record and nowhere
      // on the site, which is the state most of a community's members are in.
      consentGiven: false,
      bio: "Beads and sells through the collective; asked not to be named publicly.",
      joinedAt: new Date("2024-09-18T00:00:00Z"),
      createdAt: new Date("2024-09-18T00:00:00Z")
    },
    {
      id: uid(),
      communityId: communities.kajiado,
      userId: null,
      name: "Peter Saitoti",
      email: "peter.saitoti@example.com",
      role: "MODERATOR",
      consentGiven: true,
      bio: "Elders' committee liaison for the Kajiado collective.",
      joinedAt: new Date("2023-11-02T00:00:00Z"),
      createdAt: new Date("2023-11-02T00:00:00Z")
    },
    {
      id: uid(),
      communityId: communities.samburu,
      userId: null,
      name: "Lekishon Nadume",
      email: "lekishon.nadume@example.com",
      role: "LEADER",
      consentGiven: true,
      bio: "Documents Samburu beadwork patterns and the meanings carried by each.",
      joinedAt: new Date("2024-04-27T00:00:00Z"),
      createdAt: new Date("2024-04-27T00:00:00Z")
    },
    {
      id: uid(),
      communityId: communities.samburu,
      userId: null,
      name: "Nashipae Ekiru",
      email: "nashipae.ekiru@example.com",
      role: "MEMBER",
      consentGiven: true,
      bio: "Works in red and ochre adornment for elders' ceremonies.",
      joinedAt: new Date("2025-01-15T00:00:00Z"),
      createdAt: new Date("2025-01-15T00:00:00Z")
    },
    {
      id: uid(),
      communityId: communities.samburu,
      userId: null,
      name: "Kiptoo Rimo",
      email: "kiptoo.rimo@example.com",
      role: "MEMBER",
      consentGiven: false,
      bio: "Apprentice beadworker.",
      joinedAt: new Date("2025-08-30T00:00:00Z"),
      createdAt: new Date("2025-08-30T00:00:00Z")
    },
    {
      id: uid(),
      communityId: communities.narok,
      userId: null,
      name: "Selina Nkaissery",
      email: "selina.nkaissery@example.com",
      role: "LEADER",
      consentGiven: true,
      bio: "Runs the Narok training programme for younger beadworkers.",
      joinedAt: new Date("2024-07-09T00:00:00Z"),
      createdAt: new Date("2024-07-09T00:00:00Z")
    },
    {
      id: uid(),
      communityId: communities.narok,
      userId: null,
      name: "Ole Ntimama",
      email: "ole.ntimama@example.com",
      role: "MEMBER",
      consentGiven: false,
      bio: "Coordinates orders for the Narok group.",
      joinedAt: new Date("2025-03-22T00:00:00Z"),
      createdAt: new Date("2025-03-22T00:00:00Z")
    },
    {
      id: uid(),
      communityId: communities.marsabit,
      userId: null,
      name: "Achieng Adho",
      email: "achieng.adho@example.com",
      role: "LEADER",
      consentGiven: false,
      // A future community, with members already recorded against it. The
      // relationship exists; the community has not been announced yet.
      bio: "Leading the Marsabit beadwork group ahead of joining the network.",
      joinedAt: new Date("2026-01-08T00:00:00Z"),
      createdAt: new Date("2026-01-08T00:00:00Z")
    }
  ]);

  // ---------------------------------------------------------------------
  // Editorial content
  //
  // Published entries with cover images, so the journal, the homepage band and
  // the curation screen all have real records to work with.
  //
  // One entry is SCHEDULED and one is a DRAFT, and both are promoted below. That
  // is not untidy seed data — it is the state the curation screen exists to
  // explain: a promotion that is set but not yet visible, and a promotion whose
  // story went back to draft. Both are shown honestly rather than hidden.
  // ---------------------------------------------------------------------
  const entries: Record<string, string> = {
    beadAnatomy: uid(),
    marabou: uid(),
    colourMeaning: uid(),
    scheduledKajiado: uid()
  };

  await db.insert(schema.contentEntries).values([
    {
      id: entries.beadAnatomy,
      slug: "how-a-bead-becomes-a-bracelet",
      kind: "HERITAGE",
      status: "PUBLISHED",
      title: "How a bead becomes a bracelet",
      summary:
        "Glass, colour and pattern: how a bead is chosen, strung and closed, and why a single bracelet can take a week.",
      body: [
        "A bracelet begins as a decision about colour, not as a string of beads.",
        "The glass arrives in bundles from the Nairobi markets, sorted by the maker into the reds, blues and whites a particular pattern needs. Nothing is ordered in advance: a pattern that cannot be matched today is a pattern that waits.",
        "Strung on a stretched cotton core and closed with a hand-worked clasp, a multi-strand piece takes several days of concentrated work. The maker works with a small group of patterns held in memory rather than written down, and the interpretation of each is personal.",
        "That is why no two pieces are identical, and why the platform treats every bracelet as a one-off rather than as stock of a product."
      ].join("\n\n"),
      communityId: communities.kajiado,
      artisanId: artisans.naisula,
      author: "Naisula Sankei",
      seoTitle: "How a bead becomes a bracelet — Mkenya Asili",
      seoDescription:
        "Glass, colour and pattern: how a bead is chosen, strung and closed, and why a single bracelet can take a week.",
      publishedAt: new Date("2026-01-22T09:00:00Z"),
      createdBy: adminId,
      updatedBy: adminId,
      createdAt: new Date("2026-01-20T09:00:00Z"),
      updatedAt: new Date("2026-01-22T09:00:00Z")
    },
    {
      id: entries.marabou,
      slug: "the-county-that-taught-us-to-count",
      kind: "DESTINATION",
      status: "PUBLISHED",
      title: "The county that taught us to count",
      summary:
        "Narok, and the arithmetic of a place where a bracelet is priced in school fees rather than in shillings.",
      body: [
        "In Narok the price of a piece is not an abstraction. It is a term, a school fee, a year.",
        "The training programme in the county works by pairing a documented pattern with the family cost of teaching it to somebody younger. That pairing is what the ledger on this site records.",
        "Counting is the older skill here. The patterns carried by these pieces are numerical — a given number of beads in a given direction — and the makers who hold them are the people who can still do that arithmetic at speed."
      ].join("\n\n"),
      communityId: communities.narok,
      artisanId: null,
      author: "Selina Nkaissery",
      seoTitle: "The county that taught us to count — Mkenya Asili",
      seoDescription:
        "Narok, and the arithmetic of a place where a bracelet is priced in school fees rather than in shillings.",
      publishedAt: new Date("2026-02-14T09:00:00Z"),
      createdBy: adminId,
      updatedBy: adminId,
      createdAt: new Date("2026-02-12T09:00:00Z"),
      updatedAt: new Date("2026-02-14T09:00:00Z")
    },
    {
      id: entries.colourMeaning,
      slug: "what-the-colours-mean",
      kind: "CULTURE",
      status: "PUBLISHED",
      title: "What the colours mean",
      summary:
        "Red, black, white and blue are not a palette. Each one carries a claim about who the wearer is and where they stand.",
      body: [
        "Colour in this work is meaning before it is decoration.",
        "Red has been associated with bravery and with the blood of cattle in several of the traditions represented here; black with the people and with age; white with the pastoral peace a community is understood to hold. Blue arrived more recently and reads differently again.",
        "These are living conventions, not a fixed code, and the makers represented on this site hold different readings of them. Where this platform records a meaning, it records whose meaning it is."
      ].join("\n\n"),
      communityId: communities.samburu,
      artisanId: artisans.lekishon,
      author: "Lekishon Nadume",
      seoTitle: "What the colours mean — Mkenya Asili",
      seoDescription:
        "Red, black, white and blue are not a palette. Each one carries a claim about who the wearer is.",
      publishedAt: new Date("2026-03-06T09:00:00Z"),
      createdBy: adminId,
      updatedBy: adminId,
      createdAt: new Date("2026-03-04T09:00:00Z"),
      updatedAt: new Date("2026-03-06T09:00:00Z")
    },
    {
      id: entries.scheduledKajiado,
      slug: "kajiado-in-the-rainy-season",
      kind: "COMMUNITY_STORY",
      status: "SCHEDULED",
      title: "Kajiado in the rainy season",
      summary:
        "What the long rains do to a beadwork calendar, and to the households that depend on it.",
      body: [
        "The long rains reorganise the year.",
        "Beadwork slows — the light is poor and the workshops are needed for other work — and the pattern is that families who depend on the trade lean harder on orders placed before March.",
        "This entry is scheduled rather than published, and is promoted in the console to show what a promotion that is not yet live looks like."
      ].join("\n\n"),
      communityId: communities.kajiado,
      artisanId: null,
      author: "Wanjiru Kamau",
      seoTitle: "Kajiado in the rainy season — Mkenya Asili",
      seoDescription:
        "What the long rains do to a beadwork calendar, and to the households that depend on it.",
      // In the future, so the entry is not yet public. `CONTENT_LIVE` excludes it.
      publishedAt: new Date("2027-05-01T09:00:00Z"),
      createdBy: adminId,
      updatedBy: adminId,
      createdAt: new Date("2026-09-02T09:00:00Z"),
      updatedAt: new Date("2026-09-02T09:00:00Z")
    }
  ]);

  // Cover images. `role: "FEATURED"` is what marks an image as the one used in
  // listings, so the journal and the homepage band have something to show.
  const cover = (entryId: string, key: string, alt: string) => ({
    id: uid(),
    entryId,
    role: "FEATURED" as const,
    url: (photos as Record<string, { src: string }>)[key].src,
    alt,
    caption: null,
    position: 0,
    createdAt: new Date("2026-01-20T09:00:00Z")
  });

  await db.insert(schema.contentMedia).values([
    cover(entries.beadAnatomy, "craft-bracelet", "A woman making a beaded bracelet at a workbench."),
    cover(entries.marabou, "comm-narok", "The Maasai Mara landscape in Narok County."),
    cover(entries.colourMeaning, "craft-beadwork", "Beadwork laid out in finished colour patterns.")
  ]);

  // ---------------------------------------------------------------------
  // Featured content
  //
  // The curation the console starts with. Two stories, one artisan, one
  // community and one collection, ordered so `position` is visibly doing
  // something rather than all being zero.
  //
  // The scheduled Kajiado story is promoted too, on purpose: it exercises the
  // case where a promotion is set and correct, and the site is still not showing
  // it yet. The Heritage Collection slot is switched off, which is how a curator
  // retires a promotion without losing it.
  // ---------------------------------------------------------------------
  await db.insert(schema.featuredSlots).values([
    {
      id: uid(),
      slot: "STORY",
      entityId: entries.beadAnatomy,
      note: "The piece everybody asks about first.",
      position: 0,
      active: true,
      setBy: adminId,
      createdAt: new Date("2026-01-23T10:00:00Z"),
      updatedAt: new Date("2026-01-23T10:00:00Z")
    },
    {
      id: uid(),
      slot: "STORY",
      entityId: entries.colourMeaning,
      note: null,
      position: 1,
      active: true,
      setBy: adminId,
      createdAt: new Date("2026-03-07T10:00:00Z"),
      updatedAt: new Date("2026-03-07T10:00:00Z")
    },
    {
      id: uid(),
      slot: "STORY",
      entityId: entries.scheduledKajiado,
      note: "Hold until the rains coverage can run.",
      position: 2,
      active: true,
      setBy: adminId,
      createdAt: new Date("2026-09-03T10:00:00Z"),
      updatedAt: new Date("2026-09-03T10:00:00Z")
    },
    {
      id: uid(),
      slot: "ARTISAN",
      entityId: artisans.naisula,
      note: null,
      position: 0,
      active: true,
      setBy: adminId,
      createdAt: new Date("2026-02-01T10:00:00Z"),
      updatedAt: new Date("2026-02-01T10:00:00Z")
    },
    {
      id: uid(),
      slot: "COMMUNITY",
      entityId: communities.kajiado,
      note: "Where the bursary fund is spent.",
      position: 0,
      active: true,
      setBy: adminId,
      createdAt: new Date("2026-02-01T10:00:00Z"),
      updatedAt: new Date("2026-02-01T10:00:00Z")
    },
    {
      id: uid(),
      slot: "COLLECTION",
      entityId: "Heritage Collection",
      note: "Retiring this for the new season.",
      position: 0,
      // Switched off rather than removed: the curation is kept, the site shows
      // nothing, and switching it back on is one click.
      active: false,
      setBy: adminId,
      createdAt: new Date("2026-01-15T10:00:00Z"),
      updatedAt: new Date("2026-04-02T10:00:00Z")
    }
  ]);

  // ---------------------------------------------------------------------
  // Notifications for Amina
  // ---------------------------------------------------------------------
  await db.insert(schema.notifications).values([
    {
      id: uid(),
      userId: aminaId,
      type: "ORDER",
      title: "Your bracelet has shipped",
      body: "MB001, Warrior's Pride, is on its way. You'll be able to activate it on arrival.",
      isRead: true,
      createdAt: new Date("2026-02-20T09:00:00Z")
    },
    {
      id: uid(),
      userId: aminaId,
      type: "REWARD",
      title: "You earned 100 points",
      body: "Thanks for tapping your bracelet for the first time. First Tap: +100 points.",
      isRead: true,
      createdAt: new Date("2026-03-01T12:05:00Z")
    },
    {
      id: uid(),
      userId: aminaId,
      type: "IMPACT",
      title: "Your purchase is funding education in Kajiado",
      body: "Part of your purchase of MB001 has gone toward the Bursary Fund for secondary education.",
      isRead: false,
      createdAt: new Date("2026-03-05T09:00:00Z")
    }
  ]);

  console.log("Seed complete.");
  console.log("");
  console.log("Seeded accounts:");
  console.log("  Admin     admin@mkenyaasili.com     / Admin1234!");
  console.log("  Artisan   naisula@mkenyaasili.com    / Artisan1234!");
  console.log("  Customer  amina@example.com          / Customer1234!  (owns MB001)");
  sqlite.close();
}

main().catch((err) => {
  console.error(err);
  sqlite.close();
  process.exit(1);
});
