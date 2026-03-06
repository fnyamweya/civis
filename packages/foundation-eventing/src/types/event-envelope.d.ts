import type { CorrelationId, EventId, TenantId } from "@juris/kernel/types";
export interface EventEnvelope<TPayload> {
    readonly eventId: EventId;
    readonly tenantId: TenantId;
    readonly residency: string;
    readonly streamId: string;
    readonly streamType: string;
    readonly streamVersion: number;
    readonly eventType: string;
    readonly eventVersion: number;
    readonly occurredAt: string;
    readonly recordedAt: string;
    readonly correlationId: CorrelationId;
    readonly causationId: EventId | null;
    readonly payload: TPayload;
    readonly payloadHash: string;
    readonly prevEventHash: string | null;
    readonly streamHash: string;
    readonly signature: string | null;
    readonly keyId: string | null;
    readonly metadata: Readonly<Record<string, unknown>>;
}
//# sourceMappingURL=event-envelope.d.ts.map