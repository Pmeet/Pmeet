/**
 * Applies src/lib/db/schema.sql to the database.
 * Safe to run repeatedly (all statements are IF NOT EXISTS).
 *
 * Reads the connection string from DATABASE_URL, or from the env vars the
 * Supabase/Vercel Postgres integrations set (prefers the DIRECT, non-pooled
 * connection since DDL over a transaction pooler can misbehave).
 *
 *   DATABASE_URL=postgres://... npm run db:schema
 */
import { readFileSync } from "fs";
import postgres from "postgres";

const url =
  process.env.DATABASE_URL_UNPOOLED ||
  process.env.POSTGRES_URL_NON_POOLING ||
  process.env.DATABASE_URL ||
  process.env.POSTGRES_URL ||
  process.env.POSTGRES_PRISMA_URL ||
  "";
if (!url) {
  console.error(
    "No database connection string found. Set DATABASE_URL (or connect Supabase/" +
      "Vercel Postgres, which sets POSTGRES_URL_NON_POOLING). Nothing to do."
  );
  process.exit(1);
}

const local = url.includes("localhost") || url.includes("127.0.0.1");
const sql = postgres(url, {
  max: 1,
  ssl: local ? undefined : "require",
  prepare: url.includes(":6543") || url.includes("pooler.supabase") ? false : undefined,
});

const schema = readFileSync(new URL("../src/lib/db/schema.sql", import.meta.url), "utf8");

try {
  await sql.unsafe(schema);
  console.log("Schema applied successfully.");
} finally {
  await sql.end();
}
