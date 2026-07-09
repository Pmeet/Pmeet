/**
 * Applies src/lib/db/schema.sql to the database in DATABASE_URL.
 * Safe to run repeatedly (all statements are IF NOT EXISTS).
 *
 *   DATABASE_URL=postgres://... npm run db:schema
 */
import { readFileSync } from "fs";
import postgres from "postgres";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set. Nothing to do.");
  process.exit(1);
}

const sql = postgres(url, {
  max: 1,
  ssl: url.includes("localhost") ? undefined : "require",
});

const schema = readFileSync(new URL("../src/lib/db/schema.sql", import.meta.url), "utf8");

try {
  await sql.unsafe(schema);
  console.log("Schema applied successfully.");
} finally {
  await sql.end();
}
