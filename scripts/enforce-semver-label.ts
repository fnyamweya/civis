import { readFileSync } from "node:fs";

const labelsFile = process.env["PR_LABELS_FILE"] ?? "";
if (!labelsFile) {
  throw new Error("PR_LABELS_FILE not set");
}

const labels = JSON.parse(readFileSync(labelsFile, "utf8")) as string[];
const allowed = new Set(["semver:major", "semver:minor", "semver:patch", "semver:none"]);

const found = labels.find((label) => allowed.has(label));
if (!found) {
  console.error("Missing semver label (semver:major|minor|patch|none)");
  process.exit(1);
}
