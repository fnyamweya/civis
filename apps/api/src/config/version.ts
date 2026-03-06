import { readFileSync } from "node:fs";

export type VersionManifest = {
  appVersion: string;
  gitSha: string;
  buildId: string;
  builtAt: string;
  branch: string;
  releaseChannel: string;
  contracts: {
    snapshotHash: string;
  };
  migrations: {
    latest: string;
    appliedCount: number;
  };
  dirty: boolean;
};

let cached: VersionManifest | null = null;

export function getVersionManifest(): VersionManifest | null {
  if (cached) return cached;
  try {
    const raw = readFileSync(new URL("../../../../build/version.json", import.meta.url), "utf8");
    cached = JSON.parse(raw) as VersionManifest;
    return cached;
  } catch {
    return null;
  }
}
