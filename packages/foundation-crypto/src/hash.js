import { createHash } from "node:crypto";
import { canonicalizeJson } from "./canonical-json.js";
export function hashSha256(input) {
    return createHash("sha256").update(input).digest("hex");
}
export function hashJson(value) {
    return hashSha256(canonicalizeJson(value));
}
//# sourceMappingURL=hash.js.map