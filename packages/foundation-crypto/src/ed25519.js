import { sign, verify } from "node:crypto";
export function signEd25519(payload, privateKey) {
    const signature = sign(null, Buffer.isBuffer(payload) ? payload : Buffer.from(payload), privateKey);
    return signature.toString("base64");
}
export function verifyEd25519(payload, signatureBase64, publicKey) {
    const signature = Buffer.from(signatureBase64, "base64");
    return verify(null, Buffer.isBuffer(payload) ? payload : Buffer.from(payload), publicKey, signature);
}
//# sourceMappingURL=ed25519.js.map