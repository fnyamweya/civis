import { execSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import * as semver from "semver";
import { parse as parseYaml } from "yaml";

const version = readFileSync(new URL("../VERSION", import.meta.url), "utf8").trim();

const labelsFile = process.env["PR_LABELS_FILE"] ?? "";
const explicitBump = process.env["BUMP_LABEL"] ?? "";

function getBumpLabel(): string {
  if (explicitBump) return explicitBump;
  if (!labelsFile) return "";
  try {
    const labels = JSON.parse(readFileSync(labelsFile, "utf8")) as string[];
    return labels.find((label) => label.startsWith("semver:")) ?? "";
  } catch {
    return "";
  }
}

const bumpLabel = getBumpLabel();

function getBaseRef(): string {
  const envBase = process.env["CONTRACTS_BASE_REF"];
  if (envBase) return envBase;
  const githubBase = process.env["GITHUB_BASE_REF"];
  if (githubBase) return `origin/${githubBase}`;
  return "origin/main";
}

function safeMergeBase(baseRef: string): string | null {
  try {
    return execSync(`git merge-base ${baseRef} HEAD`).toString().trim();
  } catch {
    try {
      return execSync(`git rev-parse ${baseRef}`).toString().trim();
    } catch {
      return null;
    }
  }
}

function parseDiffStatuses(base: string): Array<{ status: string; path: string; nextPath?: string }> {
  const diffOutput = execSync(`git diff --name-status ${base}...HEAD -- contracts`).toString().trim();
  if (!diffOutput) return [];
  return diffOutput.split("\n").map((line) => {
    const [status, path, nextPath] = line.split("\t");
    return { status, path, nextPath };
  });
}

const baseRef = getBaseRef();
const base = safeMergeBase(baseRef);
const changes = base ? parseDiffStatuses(base) : [];
const contractsChanged = changes.length > 0;
const breakingChanges = changes.some((change) => change.status.startsWith("D") || change.status.startsWith("R"));

if (contractsChanged && bumpLabel === "semver:none") {
  console.error("Contracts changed but semver:none selected.");
  process.exit(1);
}

if (contractsChanged && bumpLabel === "semver:patch") {
  console.error("Contracts changed but bump is patch. Use semver:minor or semver:major.");
  process.exit(1);
}

if (breakingChanges && bumpLabel !== "semver:major") {
  console.error("Breaking contract changes require semver:major label.");
  process.exit(1);
}

const contractsDir = new URL("../contracts", import.meta.url).pathname;
const contractFiles = [
  join(contractsDir, "api/openapi.yaml"),
  ...readdirSync(join(contractsDir, "events")).map((file) => join(contractsDir, "events", file)),
  ...readdirSync(join(contractsDir, "webhooks")).map((file) => join(contractsDir, "webhooks", file)),
];

const missingMetadata: string[] = [];

function validateVersion(value: string, context: string): void {
  if (!semver.valid(value)) {
    missingMetadata.push(`${context}: invalid semver '${value}'`);
  }
}

function validateContractVersion(value: string, context: string): void {
  if (!/^v\d+(\.\d+)*$/.test(value)) {
    missingMetadata.push(`${context}: invalid contractVersion '${value}'`);
  }
}

function validateSchemaMetadata(schemaPath: string): void {
  const schema = JSON.parse(readFileSync(schemaPath, "utf8")) as Record<string, unknown>;
  const requiredFields = [
    "contractName",
    "contractVersion",
    "introducedInAppVersion",
    "deprecatedInAppVersion",
    "removedInAppVersion",
  ];

  for (const field of requiredFields) {
    if (!(field in schema)) {
      missingMetadata.push(`${schemaPath}: missing ${field}`);
    }
  }

  const introduced = schema["introducedInAppVersion"];
  if (typeof introduced === "string") {
    validateVersion(introduced, schemaPath);
  }

  const deprecated = schema["deprecatedInAppVersion"];
  if (typeof deprecated === "string") {
    validateVersion(deprecated, schemaPath);
  } else if (deprecated !== null && deprecated !== undefined) {
    missingMetadata.push(`${schemaPath}: deprecatedInAppVersion must be null or semver string`);
  }

  const removed = schema["removedInAppVersion"];
  if (typeof removed === "string") {
    validateVersion(removed, schemaPath);
  } else if (removed !== null && removed !== undefined) {
    missingMetadata.push(`${schemaPath}: removedInAppVersion must be null or semver string`);
  }

  const contractVersion = schema["contractVersion"];
  if (typeof contractVersion === "string") {
    validateContractVersion(contractVersion, schemaPath);
  }
}

function extractYamlValue(text: string, key: string): string | null {
  const regex = new RegExp(`^\\s*${key}:\\s*(.+)$`, "m");
  const match = text.match(regex);
  if (!match) return null;
  return match[1]?.trim().replace(/^"|"$/g, "").replace(/^'|'$/g, "") ?? null;
}

function validateOpenApiMetadata(openapiPath: string): void {
  const text = readFileSync(openapiPath, "utf8");
  if (!/\nx-contract:\n/.test(`\n${text}`)) {
    missingMetadata.push(`${openapiPath}: missing x-contract block`);
    return;
  }

  const requiredFields = [
    "contractName",
    "contractVersion",
    "introducedInAppVersion",
    "deprecatedInAppVersion",
    "removedInAppVersion",
  ];

  for (const field of requiredFields) {
    const value = extractYamlValue(text, field);
    if (value === null) {
      missingMetadata.push(`${openapiPath}: missing ${field}`);
    }
  }

  const introduced = extractYamlValue(text, "introducedInAppVersion");
  if (introduced) {
    validateVersion(introduced, openapiPath);
  }

  const deprecated = extractYamlValue(text, "deprecatedInAppVersion");
  if (deprecated && deprecated !== "null") {
    validateVersion(deprecated, openapiPath);
  }

  const removed = extractYamlValue(text, "removedInAppVersion");
  if (removed && removed !== "null") {
    validateVersion(removed, openapiPath);
  }

  const contractVersion = extractYamlValue(text, "contractVersion");
  if (contractVersion) {
    validateContractVersion(contractVersion, openapiPath);
  }
}

for (const file of contractFiles) {
  if (file.endsWith(".json")) {
    validateSchemaMetadata(file);
  } else if (file.endsWith(".yaml") || file.endsWith(".yml")) {
    validateOpenApiMetadata(file);
  }
}

type BreakingChange = {
  readonly file: string;
  readonly reason: string;
};

function readBaseFile(path: string): string | null {
  if (!base) return null;
  const repoPath = path.replace(contractsDir + "/", "contracts/");
  try {
    return execSync(`git show ${base}:${repoPath}`, { stdio: ["ignore", "pipe", "ignore"] }).toString();
  } catch {
    return null;
  }
}

function detectOpenApiBreakingChanges(currentText: string, baseText: string, file: string): BreakingChange[] {
  const current = parseYaml(currentText) as { paths?: Record<string, Record<string, unknown>> } | null;
  const previous = parseYaml(baseText) as { paths?: Record<string, Record<string, unknown>> } | null;

  if (!current || !previous) return [];

  const currentPaths = current.paths ?? {};
  const previousPaths = previous.paths ?? {};

  const breaking: BreakingChange[] = [];

  for (const path of Object.keys(previousPaths)) {
    if (!(path in currentPaths)) {
      breaking.push({ file, reason: `Removed path ${path}` });
      continue;
    }
    const prevOps = Object.keys(previousPaths[path] ?? {}).map((op) => op.toLowerCase());
    const currOps = Object.keys(currentPaths[path] ?? {}).map((op) => op.toLowerCase());
    for (const op of prevOps) {
      if (!currOps.includes(op)) {
        breaking.push({ file, reason: `Removed operation ${op.toUpperCase()} ${path}` });
      }
    }
  }

  return breaking;
}

function detectSchemaBreakingChanges(currentText: string, baseText: string, file: string): BreakingChange[] {
  const current = JSON.parse(currentText) as {
    properties?: Record<string, { type?: string }>;
    required?: string[];
  };
  const previous = JSON.parse(baseText) as {
    properties?: Record<string, { type?: string }>;
    required?: string[];
  };

  const breaking: BreakingChange[] = [];
  const currentProps = current.properties ?? {};
  const previousProps = previous.properties ?? {};

  for (const key of Object.keys(previousProps)) {
    if (!(key in currentProps)) {
      breaking.push({ file, reason: `Removed property ${key}` });
      continue;
    }
    const prevType = previousProps[key]?.type;
    const currType = currentProps[key]?.type;
    if (prevType && currType && prevType !== currType) {
      breaking.push({ file, reason: `Changed type for ${key} (${prevType} -> ${currType})` });
    }
  }

  const previousRequired = new Set(previous.required ?? []);
  const currentRequired = new Set(current.required ?? []);
  for (const key of currentRequired) {
    if (!previousRequired.has(key)) {
      breaking.push({ file, reason: `Added required field ${key}` });
    }
  }

  return breaking;
}

const breakingFindings: BreakingChange[] = [];

if (base) {
  for (const file of contractFiles) {
    const baseText = readBaseFile(file);
    if (!baseText) continue;
    const currentText = readFileSync(file, "utf8");
    if (file.endsWith("openapi.yaml")) {
      breakingFindings.push(...detectOpenApiBreakingChanges(currentText, baseText, file));
    } else if (file.endsWith(".json")) {
      breakingFindings.push(...detectSchemaBreakingChanges(currentText, baseText, file));
    }
  }
}

const addedFiles = changes
  .filter((change) => change.status.startsWith("A"))
  .map((change) => join(contractsDir, change.path.replace(/^contracts\//, "")));

for (const added of addedFiles) {
  if (!contractFiles.includes(added)) {
    continue;
  }
  if (added.endsWith(".json")) {
    const schema = JSON.parse(readFileSync(added, "utf8")) as Record<string, unknown>;
    const introduced = schema["introducedInAppVersion"];
    if (typeof introduced === "string" && introduced !== version) {
      missingMetadata.push(`${added}: introducedInAppVersion must match VERSION (${version})`);
    }
  } else {
    const text = readFileSync(added, "utf8");
    const introduced = extractYamlValue(text, "introducedInAppVersion");
    if (introduced && introduced !== version) {
      missingMetadata.push(`${added}: introducedInAppVersion must match VERSION (${version})`);
    }
  }
}

if (missingMetadata.length > 0) {
  for (const issue of missingMetadata) {
    console.error(issue);
  }
  process.exit(1);
}

if (breakingFindings.length > 0 && bumpLabel !== "semver:major") {
  for (const finding of breakingFindings) {
    console.error(`Breaking contract change: ${finding.file} -> ${finding.reason}`);
  }
  process.exit(1);
}

console.log("Contract compatibility checks passed.");
