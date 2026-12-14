// Security check (spec 14): after `npm run build`, scan the browser bundle
// for secrets and server-only data. Exits 1 if anything is found.
//   npm run build && npm run check:bundle
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const root = join(process.cwd(), ".next", "static");
if (!existsSync(root)) {
  console.error("No .next/static folder. Run `npm run build` first.");
  process.exit(1);
}

// Secret values from the environment (and .env.local when present).
const env = { ...process.env };
if (existsSync(".env.local")) {
  for (const line of readFileSync(".env.local", "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*"?([^"]*)"?\s*$/);
    if (m && !env[m[1]]) env[m[1]] = m[2];
  }
}
const secretNames = Object.keys(env).filter(
  (k) => !k.startsWith("NEXT_PUBLIC_") && /(SECRET|SERVICE_ROLE|PASSWORD|PRIVATE|TOKEN|_KEY$)/.test(k),
);
const needles = [
  ...secretNames.filter((k) => (env[k] ?? "").length >= 16).map((k) => ({ label: `value of ${k}`, text: env[k] })),
  { label: "service-role env name", text: "SUPABASE_SERVICE_ROLE_KEY" },
  { label: "Razorpay secret env name", text: "RAZORPAY_KEY_SECRET" },
];
// Patterns for real keys (library code mentions the prefixes, so match full keys).
const patterns = [
  { label: "Supabase secret key", re: /sb_secret_[A-Za-z0-9_-]{20,}/ },
];
// Any JWT in the bundle must not be a service-role token.
const JWT = /eyJ[A-Za-z0-9_-]{10,}\.(eyJ[A-Za-z0-9_-]{10,})\.[A-Za-z0-9_-]{10,}/g;
function jwtRoles(content) {
  const roles = [];
  for (const m of content.matchAll(JWT)) {
    try {
      roles.push(JSON.parse(Buffer.from(m[1], "base64url").toString("utf8")).role);
    } catch {
      // not a JWT
    }
  }
  return roles;
}

function* files(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* files(p);
    else if (/\.(js|mjs|css|json|html|txt)$/.test(name)) yield p;
  }
}

let scanned = 0;
const found = [];
for (const f of files(root)) {
  scanned++;
  const content = readFileSync(f, "utf8");
  for (const n of needles) if (content.includes(n.text)) found.push(`${n.label} in ${f}`);
  for (const p of patterns) if (p.re.test(content)) found.push(`${p.label} in ${f}`);
  if (jwtRoles(content).includes("service_role")) found.push(`service-role JWT in ${f}`);
}

if (found.length) {
  console.error(`Client bundle check FAILED (${found.length}):\n  ${found.join("\n  ")}`);
  process.exit(1);
}
console.log(`Client bundle check passed: ${scanned} files, ${needles.length + patterns.length + 1} checks (${secretNames.length} secret env values).`);
