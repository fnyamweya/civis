import { hashSha256, hashJson } from "@juris/foundation-crypto";
export function computePayloadHash(payload) {
    return hashJson(payload);
}
export function computeStreamHash(input, payloadHash) {
    const content = JSON.stringify({
        payloadHash,
        prevEventHash: input.prevEventHash,
        streamId: input.streamId,
        streamType: input.streamType,
        eventType: input.eventType,
        eventVersion: input.eventVersion,
        occurredAt: input.occurredAt,
        correlationId: input.correlationId,
        causationId: input.causationId,
    });
    return hashSha256(content);
}
//# sourceMappingURL=hash-chain.js.map