import { readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const migrationsDir = resolve(new URL("../db/migrations", import.meta.url).pathname);
const rawName = process.argv.slice(2).join(" ").trim();

if (!rawName) {
  console.error("Usage: pnpm migration:create \"add_users_table\"");
  process.exit(1);
}

function toSnakeCase(input: string): string {
  return input
    .trim()
    .replace(/[\s-]+/g, "_")
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .replace(/[^a-zA-Z0-9_]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "")
    .toLowerCase();
}

function utcTimestamp(now: Date): string {
  const yyyy = String(now.getUTCFullYear());
  const mm = String(now.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(now.getUTCDate()).padStart(2, "0");
  const hh = String(now.getUTCHours()).padStart(2, "0");
  const min = String(now.getUTCMinutes()).padStart(2, "0");
  const ss = String(now.getUTCSeconds()).padStart(2, "0");
  return `${yyyy}${mm}${dd}${hh}${min}${ss}`;
}

const description = toSnakeCase(rawName);
if (!description) {
  console.error("Invalid migration name. Use letters, numbers, spaces, or dashes.");
  process.exit(1);
}

const timestamp = utcTimestamp(new Date());
const existing = readdirSync(migrationsDir).filter((file) => file.startsWith(`${timestamp}_`));
const sequences = existing
  .map((file) => Number(file.slice(15, 18)))
  .filter((value) => !Number.isNaN(value));
const nextSequence = (Math.max(0, ...sequences) + 1).toString().padStart(3, "0");
const filename = `${timestamp}_${nextSequence}_${description}.sql`;
const filePattern = /^\d{14}_[0-9]{3}_[a-z0-9_]+\.sql$/;

if (!filePattern.test(filename)) {
  console.error(`Generated filename does not match required pattern: ${filename}`);
  process.exit(1);
}

const fullPath = join(migrationsDir, filename);

const template = `-- ${description.replace(/_/g, " ")}

-- TODO: Add migration statements here

INSERT INTO schema_migrations (id)
VALUES ('${filename}')
ON CONFLICT DO NOTHING;
`;

writeFileSync(fullPath, template, { flag: "wx" });
console.log(`Created:\n${join("migrations", filename)}`);
