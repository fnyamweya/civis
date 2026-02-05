import { hashSha256, hashJson } from "@juris/foundation-crypto";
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

export function computePayloadHash(payload: JsonValue): string {
  return hashJson(payload);
}

export function computeStreamHash(input: HashChainInput, payloadHash: string): string {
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
