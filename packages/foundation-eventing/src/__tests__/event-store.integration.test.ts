import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { readFileSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";
import { createTestDatabase } from "../testing/test-db.js";
import { JsonSchemaRegistry } from "../schema/registry.js";
import { registerBuiltinSchemas, EventTypes } from "../schema/builtin-schemas.js";
import { PostgresEventStore } from "../eventing/event-store.js";
import { InProcessEventBus } from "../event-bus/in-process-event-bus.js";
import { ConsoleLogger } from "../observability/logger.js";
import { InMemoryMetrics } from "../observability/metrics.js";
import { OutboxDispatcher } from "../dispatcher/outbox-dispatcher.js";

const tenantCreated = JSON.parse(
  readFileSync(new URL("../../test-vectors/tenant.created.v1.json", import.meta.url), "utf8")
) as Record<string, unknown>;
const tenantId = "01J9ZK4G6V4X2QK0H4D9A0E1G2";
const correlationId = "01J9ZK4GN7X8Y9Z0A1B2C3D4E5";

describe("event store integration", () => {
  const logger = new ConsoleLogger();
  let handle: Awaited<ReturnType<typeof createTestDatabase>>;

  beforeAll(async () => {
    handle = await createTestDatabase();
  });

  afterAll(async () => {
    await handle.close();
  });

  it("enforces immutability", async () => {
    const registry = new JsonSchemaRegistry();
    registerBuiltinSchemas(registry);

    const store = new PostgresEventStore(handle.db, registry);
    const result = await store.appendToStream({
      tenantId,
      residency: "EU",
      streamId: "tenant-1",
      streamType: "tenant",
      expectedVersion: 0,
      events: [
        {
          eventType: EventTypes.TenantCreated,
          eventVersion: 1,
          occurredAt: "2026-02-04T10:00:00Z",
          correlationId,
          causationId: null,
          payload: tenantCreated,
        },
      ],
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const outboxRows = await handle.db.query<{ count: string }>(
      "SELECT COUNT(*)::text AS count FROM outbox WHERE stream_id = $1",
      ["tenant-1"]
    );
    expect(outboxRows.rows[0]?.count).toBe("1");

    const firstEvent = result.value[0];
    if (!firstEvent) {
      throw new Error("Missing event envelope");
    }
    const eventId = firstEvent.eventId as string;
    let errorCaught = false;
    try {
      await handle.db.query("UPDATE event_store SET payload = '{}' WHERE event_id = $1", [eventId]);
    } catch {
      errorCaught = true;
    }

    expect(errorCaught).toBe(true);
  });

  it("rolls back outbox on schema validation failure", async () => {
    const registry = new JsonSchemaRegistry();
    registerBuiltinSchemas(registry);

    const store = new PostgresEventStore(handle.db, registry);
    const result = await store.appendToStream({
      tenantId,
      residency: "EU",
      streamId: "tenant-2",
      streamType: "tenant",
      expectedVersion: 0,
      events: [
        {
          eventType: EventTypes.TenantCreated,
          eventVersion: 1,
          occurredAt: "2026-02-04T11:00:00Z",
          correlationId,
          causationId: null,
          payload: { tenantId: "bad" } as unknown as typeof tenantCreated,
        },
      ],
    });

    expect(result.ok).toBe(false);

    const outboxRows = await handle.db.query<{ count: string }>(
      "SELECT COUNT(*)::text AS count FROM outbox WHERE stream_id = $1",
      ["tenant-2"]
    );

    expect(outboxRows.rows[0]?.count).toBe("0");
  });

  it("detects optimistic concurrency conflicts", async () => {
    const registry = new JsonSchemaRegistry();
    registerBuiltinSchemas(registry);

    const store = new PostgresEventStore(handle.db, registry);
    const first = await store.appendToStream({
      tenantId,
      residency: "EU",
      streamId: "tenant-3",
      streamType: "tenant",
      expectedVersion: 0,
      events: [
        {
          eventType: EventTypes.TenantCreated,
          eventVersion: 1,
          occurredAt: "2026-02-04T12:00:00Z",
          correlationId,
          causationId: null,
          payload: tenantCreated,
        },
      ],
    });

    expect(first.ok).toBe(true);

    const conflict = await store.appendToStream({
      tenantId,
      residency: "EU",
      streamId: "tenant-3",
      streamType: "tenant",
      expectedVersion: 0,
      events: [
        {
          eventType: EventTypes.TenantCreated,
          eventVersion: 1,
          occurredAt: "2026-02-04T12:05:00Z",
          correlationId,
          causationId: null,
          payload: tenantCreated,
        },
      ],
    });

    expect(conflict.ok).toBe(false);
    if (!conflict.ok) {
      expect(conflict.error.type).toBe("CONCURRENCY_CONFLICT");
    }
  });

  it("dispatches outbox after commit", async () => {
    const registry = new JsonSchemaRegistry();
    registerBuiltinSchemas(registry);

    const store = new PostgresEventStore(handle.db, registry);
    const append = await store.appendToStream({
      tenantId,
      residency: "EU",
      streamId: "tenant-4",
      streamType: "tenant",
      expectedVersion: 0,
      events: [
        {
          eventType: EventTypes.TenantCreated,
          eventVersion: 1,
          occurredAt: "2026-02-04T13:00:00Z",
          correlationId,
          causationId: null,
          payload: tenantCreated,
        },
      ],
    });

    expect(append.ok).toBe(true);
    if (!append.ok) return;

    let handled = 0;
    const bus = new InProcessEventBus(logger);
    bus.registerHandler(EventTypes.TenantCreated, async () => {
      handled += 1;
    });

    const dispatcher = new OutboxDispatcher(handle.db, bus, logger, new InMemoryMetrics(), {
      workerId: "test-worker",
      pollIntervalMs: 200,
      leaseMs: 2000,
      batchSize: 10,
      maxAttempts: 3,
    });

    await dispatcher.start();
    await sleep(1000);
    await dispatcher.stop();

    expect(handled).toBe(1);
  });

  
});

