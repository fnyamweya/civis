import { createHash } from "node:crypto";
import { canonicalizeJson, type JsonValue } from "./canonical-json.js";

export function hashSha256(input: string | Buffer): string {
  return createHash("sha256").update(input).digest("hex");
}

export function hashJson(value: JsonValue): string {
  return hashSha256(canonicalizeJson(value));
}
