import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;

const forbiddenPatterns = [
  /git describe/i,
  /process\.env\.VERSION/i,
  /package\.json.*version/i,
];

const forbiddenFiles = ["VERSION", "version.txt", "version.json"].map((f) => join(ROOT, f));

const allowedVersionFiles = new Set([join(ROOT, "VERSION"), join(ROOT, "build/version.json"), join(ROOT, "build/version.schema.json")]);

function walk(dir: string, files: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === ".git" || entry.name === "dist" || entry.name === "build") continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walk(path, files);
    else files.push(path);
  }
  return files;
}

const files = walk(ROOT);
const errors: string[] = [];

for (const file of files) {
  if (file.endsWith("package.json")) {
    const pkg = JSON.parse(readFileSync(file, "utf8")) as { version?: string };
    if (pkg.version && pkg.version !== "0.0.0") {
      errors.push(`Package version must be 0.0.0 (non-authoritative): ${file}`);
    }
    continue;
  }

  if (file.endsWith(".ts") || file.endsWith(".js")) {
    const content = readFileSync(file, "utf8");
    for (const pattern of forbiddenPatterns) {
      if (pattern.test(content)) {
        errors.push(`Forbidden versioning pattern in ${file}: ${pattern}`);
      }
    }
  }

  if ((file.endsWith("VERSION") || file.endsWith("version.txt") || file.endsWith("version.json")) && !allowedVersionFiles.has(file)) {
    errors.push(`Unauthorized version file detected: ${file}`);
  }
}

if (errors.length > 0) {
  console.error("Legacy versioning violations:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}
