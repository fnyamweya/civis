import { describe, it, expect } from "vitest";
import { computePayloadHash, computeStreamHash } from "../eventing/hash-chain.js";

describe("hash-chain", () => {
  it("produces deterministic hashes", () => {
    const payload = { a: 1, b: "x" };
    const payloadHash1 = computePayloadHash(payload);
    const payloadHash2 = computePayloadHash({ b: "x", a: 1 });
    expect(payloadHash1).toBe(payloadHash2);

    const streamHash1 = computeStreamHash(
      {
        payload,
        prevEventHash: null,
        streamId: "stream-1",
        streamType: "matter",
        eventType: "matter.created",
        eventVersion: 1,
        occurredAt: "2026-01-01T00:00:00Z",
        correlationId: "corr-1",
        causationId: null,
      },
      payloadHash1
    );

    const streamHash2 = computeStreamHash(
      {
        payload,
        prevEventHash: null,
        streamId: "stream-1",
        streamType: "matter",
        eventType: "matter.created",
        eventVersion: 1,
        occurredAt: "2026-01-01T00:00:00Z",
        correlationId: "corr-1",
        causationId: null,
      },
      payloadHash2
    );

    expect(streamHash1).toBe(streamHash2);
  });

  it("changes when input changes", () => {
    const payloadHash = computePayloadHash({ a: 1 });
    const hash1 = computeStreamHash(
      {
        payload: { a: 1 },
        prevEventHash: null,
        streamId: "stream-1",
        streamType: "matter",
        eventType: "matter.created",
        eventVersion: 1,
        occurredAt: "2026-01-01T00:00:00Z",
        correlationId: "corr-1",
        causationId: null,
      },
      payloadHash
    );

    const hash2 = computeStreamHash(
      {
        payload: { a: 1 },
        prevEventHash: "prev",
        streamId: "stream-1",
        streamType: "matter",
        eventType: "matter.created",
        eventVersion: 1,
        occurredAt: "2026-01-01T00:00:00Z",
        correlationId: "corr-1",
        causationId: null,
      },
      payloadHash
    );

    expect(hash1).not.toBe(hash2);
  });
});
