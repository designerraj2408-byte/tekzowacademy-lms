// Runs every migration in an in-memory Postgres (PGlite) with a minimal
// stand-in for Supabase's auth/storage schemas, then exposes helpers to act
// as a given user. Used by `npm run test:sql` (no Docker needed). The pgTAP
// suites in ../database remain the source of truth on a real Supabase stack.
import { PGlite } from "@electric-sql/pglite";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const migrations = join(here, "..", "..", "migrations");

export async function freshDb() {
  const db = new PGlite();
  await db.exec(readFileSync(join(here, "supabase-shim.sql"), "utf8"));
  for (const f of readdirSync(migrations).filter((n) => n.endsWith(".sql")).sort()) {
    await db.exec(readFileSync(join(migrations, f), "utf8"));
  }
  return db;
}

export function makeHelpers(db) {
  let pass = 0;
  let fail = 0;
  const ok = (cond, label, extra = "") => {
    if (cond) pass++;
    else fail++;
    console.log(cond ? "  PASS" : "  FAIL", label, cond ? "" : extra);
  };
  async function as(uid, fn) {
    await db.exec(
      uid
        ? `set role authenticated; select set_config('request.jwt.claims', '{"sub":"${uid}","role":"authenticated"}', false);`
        : `set role anon; select set_config('request.jwt.claims', '', false);`,
    );
    try {
      return await fn();
    } finally {
      await db.exec("reset role;");
    }
  }
  async function q(sql) {
    try {
      return { rows: (await db.query(sql)).rows };
    } catch (e) {
      return { err: e, code: e.code, msg: e.message };
    }
  }
  const result = () => ({ pass, fail });
  return { ok, as, q, result };
}
