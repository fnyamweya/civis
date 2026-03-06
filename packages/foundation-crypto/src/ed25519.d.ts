export interface Ed25519KeyPair {
    readonly publicKey: string;
    readonly privateKey: string;
}
export declare function signEd25519(payload: string | Buffer, privateKey: string): string;
export declare function verifyEd25519(payload: string | Buffer, signatureBase64: string, publicKey: string): boolean;
//# sourceMappingURL=ed25519.d.ts.map