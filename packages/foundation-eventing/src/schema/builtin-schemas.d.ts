import type { SchemaRegistry } from "../types/interfaces.js";
export declare const EventTypes: {
    readonly TenantCreated: "tenant.created";
    readonly MatterCreated: "matter.created";
    readonly CommunicationRecorded: "communication.recorded";
    readonly SecureMessageSent: "secure_message.sent";
    readonly CalendarEventCreated: "calendar.event.created";
    readonly DeadlineCalculated: "deadline.calculated";
    readonly DocumentCreated: "document.created";
    readonly VideoTranscriptGenerated: "video.transcript.generated";
    readonly SearchIndexed: "search.indexed";
    readonly AiInsightPublished: "ai.insight.published";
    readonly AggregationRunExecuted: "aggregation.run.executed";
};
export declare function registerBuiltinSchemas(registry: SchemaRegistry): void;
//# sourceMappingURL=builtin-schemas.d.ts.map