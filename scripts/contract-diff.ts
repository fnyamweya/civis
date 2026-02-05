import { readFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";

const contractsDir = new URL("../contracts", import.meta.url).pathname;
const baselineFile = process.env["CONTRACTS_BASELINE"] ?? "";

function hashContracts(): string {
  const entries = readdirSync(contractsDir, { withFileTypes: true })
    .flatMap((entry) => (entry.isDirectory() ? readdirSync(join(contractsDir, entry.name)).map((f) => join(entry.name, f)) : [entry.name]))
    .sort();

  const hash = createHash("sha256");
  for (const entry of entries) {
    hash.update(entry);
    hash.update(readFileSync(join(contractsDir, entry), "utf8"));
  }
  return hash.digest("hex");
}

const current = hashContracts();

if (baselineFile) {
  const baseline = readFileSync(baselineFile, "utf8").trim();
  if (baseline === current) {
    console.log("Contracts unchanged");
  } else {
    console.log(`Contracts changed: ${baseline} -> ${current}`);
  }
}

if (!current) {
  throw new Error("Contract snapshot hash missing");
}
