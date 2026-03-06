import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const contractsDir = new URL("../contracts", import.meta.url).pathname;

export function computeContractsSnapshot(): string {
  const entries = readdirSync(contractsDir, { withFileTypes: true })
    .flatMap((entry) =>
      entry.isDirectory()
        ? readdirSync(join(contractsDir, entry.name)).map((file) => `${entry.name}/${file}`)
        : [entry.name]
    )
    .sort();

  const hash = createHash("sha256");
  for (const entry of entries) {
    const raw = readFileSync(join(contractsDir, entry), "utf8");
    const normalized = raw.replace(/\r\n/g, "\n");
    hash.update(entry);
    hash.update("\n");
    hash.update(normalized);
    hash.update("\n");
  }

  return hash.digest("hex");
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const snapshot = computeContractsSnapshot();
  if (!snapshot) {
    throw new Error("Contract snapshot hash missing");
  }
  console.log(snapshot);
}
