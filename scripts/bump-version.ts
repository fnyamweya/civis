import { readFileSync, writeFileSync } from "node:fs";
import semver from "semver";

const bump = process.env["BUMP_TYPE"] ?? "";
const prerelease = process.env["PRERELEASE_TAG"];
const versionPath = new URL("../VERSION", import.meta.url);

const current = readFileSync(versionPath, "utf8").trim();

if (!semver.valid(current)) {
  throw new Error(`Invalid VERSION: ${current}`);
}

let next: string | null = null;
if (bump === "major" || bump === "minor" || bump === "patch") {
  next = semver.inc(current, bump);
}

if (bump === "prerelease" && prerelease) {
  next = semver.inc(current, "prerelease", prerelease);
}

if (!next) {
  throw new Error(`Unsupported bump type: ${bump}`);
}

writeFileSync(versionPath, `${next}\n`);
console.log(next);
