import { sign, verify } from "node:crypto";

export interface Ed25519KeyPair {
  readonly publicKey: string;
  readonly privateKey: string;
}

export function signEd25519(payload: string | Buffer, privateKey: string): string {
  const signature = sign(null, Buffer.isBuffer(payload) ? payload : Buffer.from(payload), privateKey);
  return signature.toString("base64");
}

export function verifyEd25519(
  payload: string | Buffer,
  signatureBase64: string,
  publicKey: string
): boolean {
  const signature = Buffer.from(signatureBase64, "base64");
  return verify(null, Buffer.isBuffer(payload) ? payload : Buffer.from(payload), publicKey, signature);
}
