import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const migrationsDir = new URL("../db/migrations", import.meta.url).pathname;
const destructivePatterns = [/\bDROP\b/i, /\bTRUNCATE\b/i, /\bALTER\s+TABLE\s+.*DROP\b/i];

const files = readdirSync(migrationsDir).filter((file) => file.endsWith(".sql")).sort();
const errors: string[] = [];

for (const file of files) {
  const content = readFileSync(join(migrationsDir, file), "utf8");
  if (content.includes("-- juris:allow-destructive")) {
    continue;
  }
  for (const pattern of destructivePatterns) {
    if (pattern.test(content)) {
      errors.push(`Destructive migration detected: ${file} (${pattern})`);
    }
  }
}

if (errors.length > 0) {
  console.error("Migration safety violations:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}
