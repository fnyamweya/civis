import { execSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const version = readFileSync(new URL("../VERSION", import.meta.url), "utf8").trim();
const previousTag = process.env["PREVIOUS_TAG"] ?? "";

const range = previousTag ? `${previousTag}..HEAD` : "HEAD";
const log = execSync(`git --no-pager log ${range} --pretty=format:'- %s (%h)'`, { encoding: "utf8" });

const content = `# Juris ${version}\n\n${log}\n`;
writeFileSync(new URL("../build/CHANGELOG.md", import.meta.url), content);
