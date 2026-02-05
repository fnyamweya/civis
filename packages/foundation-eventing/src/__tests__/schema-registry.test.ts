import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { JsonSchemaRegistry } from "../schema/registry.js";
import { registerBuiltinSchemas, EventTypes } from "../schema/builtin-schemas.js";
const tenantCreated = JSON.parse(
  readFileSync(new URL("../../test-vectors/tenant.created.v1.json", import.meta.url), "utf8")
) as Record<string, unknown>;
const matterCreated = JSON.parse(
  readFileSync(new URL("../../test-vectors/matter.created.v1.json", import.meta.url), "utf8")
) as Record<string, unknown>;
const communicationRecorded = JSON.parse(
  readFileSync(new URL("../../test-vectors/communication.recorded.v1.json", import.meta.url), "utf8")
) as Record<string, unknown>;
const secureMessageSent = JSON.parse(
  readFileSync(new URL("../../test-vectors/secure_message.sent.v1.json", import.meta.url), "utf8")
) as Record<string, unknown>;
const calendarEventCreated = JSON.parse(
  readFileSync(new URL("../../test-vectors/calendar.event.created.v1.json", import.meta.url), "utf8")
) as Record<string, unknown>;
const deadlineCalculated = JSON.parse(
  readFileSync(new URL("../../test-vectors/deadline.calculated.v1.json", import.meta.url), "utf8")
) as Record<string, unknown>;
const documentCreated = JSON.parse(
  readFileSync(new URL("../../test-vectors/document.created.v1.json", import.meta.url), "utf8")
) as Record<string, unknown>;
const videoTranscriptGenerated = JSON.parse(
  readFileSync(new URL("../../test-vectors/video.transcript.generated.v1.json", import.meta.url), "utf8")
) as Record<string, unknown>;
const searchIndexed = JSON.parse(
  readFileSync(new URL("../../test-vectors/search.indexed.v1.json", import.meta.url), "utf8")
) as Record<string, unknown>;
const aiInsightPublished = JSON.parse(
  readFileSync(new URL("../../test-vectors/ai.insight.published.v1.json", import.meta.url), "utf8")
) as Record<string, unknown>;

describe("schema registry", () => {
  it("validates builtin event schemas", () => {
    const registry = new JsonSchemaRegistry();
    registerBuiltinSchemas(registry);

    expect(registry.validate(EventTypes.TenantCreated, 1, tenantCreated).ok).toBe(true);
    expect(registry.validate(EventTypes.MatterCreated, 1, matterCreated).ok).toBe(true);
    expect(registry.validate(EventTypes.CommunicationRecorded, 1, communicationRecorded).ok).toBe(true);
    expect(registry.validate(EventTypes.SecureMessageSent, 1, secureMessageSent).ok).toBe(true);
    expect(registry.validate(EventTypes.CalendarEventCreated, 1, calendarEventCreated).ok).toBe(true);
    expect(registry.validate(EventTypes.DeadlineCalculated, 1, deadlineCalculated).ok).toBe(true);
    expect(registry.validate(EventTypes.DocumentCreated, 1, documentCreated).ok).toBe(true);
    expect(registry.validate(EventTypes.VideoTranscriptGenerated, 1, videoTranscriptGenerated).ok).toBe(true);
    expect(registry.validate(EventTypes.SearchIndexed, 1, searchIndexed).ok).toBe(true);
    expect(registry.validate(EventTypes.AiInsightPublished, 1, aiInsightPublished).ok).toBe(true);
  });
});
