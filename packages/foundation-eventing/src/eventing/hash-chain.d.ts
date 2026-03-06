import type { JsonValue } from "@juris/foundation-crypto";
export interface HashChainInput {
    readonly payload: JsonValue;
    readonly prevEventHash: string | null;
    readonly streamId: string;
    readonly streamType: string;
    readonly eventType: string;
    readonly eventVersion: number;
    readonly occurredAt: string;
    readonly correlationId: string;
    readonly causationId: string | null;
}
export declare function computePayloadHash(payload: JsonValue): string;
export declare function computeStreamHash(input: HashChainInput, payloadHash: string): string;
//# sourceMappingURL=hash-chain.d.ts.map