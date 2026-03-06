import type { MiddlewareHandler } from "hono";
import type { AppEnv } from "../server.js";
import { getVersionManifest } from "../config/version.js";

export function versionHeaders(): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    const version = getVersionManifest();
    if (version) {
      c.header("X-Juris-App-Version", version.appVersion);
      c.header("X-Juris-Git-Sha", version.gitSha);
      c.header("X-Juris-Contract-Snapshot", version.contracts.snapshotHash);
    }

    await next();
  };
}
