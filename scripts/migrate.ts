import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import path from "path";

const dbPath = (process.env.DATABASE_URL ?? "file:./dev.db").replace(/^file:/, "");
const sqlite = new Database(path.resolve(process.cwd(), dbPath));
sqlite.pragma("foreign_keys = ON");
const db = drizzle(sqlite);

migrate(db, { migrationsFolder: path.resolve(process.cwd(), "src/db/migrations") });
console.log("Migrations applied to", dbPath);
sqlite.close();
