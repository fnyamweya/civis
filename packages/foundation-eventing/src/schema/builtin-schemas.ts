import tenantCreated from "../../schemas/tenant.created.v1.json" with { type: "json" };
import matterCreated from "../../schemas/matter.created.v1.json" with { type: "json" };
import communicationRecorded from "../../schemas/communication.recorded.v1.json" with { type: "json" };
import secureMessageSent from "../../schemas/secure_message.sent.v1.json" with { type: "json" };
import calendarEventCreated from "../../schemas/calendar.event.created.v1.json" with { type: "json" };
import deadlineCalculated from "../../schemas/deadline.calculated.v1.json" with { type: "json" };
import documentCreated from "../../schemas/document.created.v1.json" with { type: "json" };
import videoTranscriptGenerated from "../../schemas/video.transcript.generated.v1.json" with { type: "json" };
import searchIndexed from "../../schemas/search.indexed.v1.json" with { type: "json" };
import aiInsightPublished from "../../schemas/ai.insight.published.v1.json" with { type: "json" };
import aggregationRunExecuted from "../../schemas/aggregation.run.executed.v1.json" with { type: "json" };
import type { SchemaRegistry } from "../types/interfaces.js";

export const EventTypes = {
  TenantCreated: "tenant.created",
  MatterCreated: "matter.created",
  CommunicationRecorded: "communication.recorded",
  SecureMessageSent: "secure_message.sent",
  CalendarEventCreated: "calendar.event.created",
  DeadlineCalculated: "deadline.calculated",
  DocumentCreated: "document.created",
  VideoTranscriptGenerated: "video.transcript.generated",
  SearchIndexed: "search.indexed",
  AiInsightPublished: "ai.insight.published",
  AggregationRunExecuted: "aggregation.run.executed",
} as const;

export function registerBuiltinSchemas(registry: SchemaRegistry): void {
  registry.register(EventTypes.TenantCreated, 1, tenantCreated);
  registry.register(EventTypes.MatterCreated, 1, matterCreated);
  registry.register(EventTypes.CommunicationRecorded, 1, communicationRecorded);
  registry.register(EventTypes.SecureMessageSent, 1, secureMessageSent);
  registry.register(EventTypes.CalendarEventCreated, 1, calendarEventCreated);
  registry.register(EventTypes.DeadlineCalculated, 1, deadlineCalculated);
  registry.register(EventTypes.DocumentCreated, 1, documentCreated);
  registry.register(EventTypes.VideoTranscriptGenerated, 1, videoTranscriptGenerated);
  registry.register(EventTypes.SearchIndexed, 1, searchIndexed);
  registry.register(EventTypes.AiInsightPublished, 1, aiInsightPublished);
  registry.register(EventTypes.AggregationRunExecuted, 1, aggregationRunExecuted);
}
