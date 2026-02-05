import type { EventStore, Logger, ReplayService, EventBus } from "../types/interfaces.js";

export class DefaultReplayService implements ReplayService {
  constructor(
    private readonly store: EventStore,
    private readonly bus: EventBus,
    private readonly logger: Logger
  ) {}

  async replayStream(options: {
    tenantId: string;
    streamId: string;
    replayMode: boolean;
  }): Promise<void> {
    let fromVersion = 1;
    const limit = 500;

    while (true) {
      const result = await this.store.readStream({
        tenantId: options.tenantId,
        streamId: options.streamId,
        fromVersion,
        limit,
      });

      if (!result.ok) {
        throw new Error(result.error.type);
      }

      if (result.value.length === 0) {
        break;
      }

      for (const envelope of result.value) {
        await this.bus.publish(envelope, options.replayMode);
        fromVersion = envelope.streamVersion + 1;
      }
    }

    this.logger.info("Replay completed", {
      tenantId: options.tenantId,
      streamId: options.streamId,
      replayMode: options.replayMode,
    });
  }

  async replayByType(options: {
    tenantId: string;
    eventType: string;
    replayMode: boolean;
  }): Promise<void> {
    let cursor = "1970-01-01T00:00:00Z";
    const limit = 500;

    while (true) {
      const result = await this.store.readByType({
        tenantId: options.tenantId,
        eventType: options.eventType,
        fromOccurredAt: cursor,
        limit,
      });

      if (!result.ok) {
        throw new Error(result.error.type);
      }

      if (result.value.length === 0) {
        break;
      }

      for (const envelope of result.value) {
        await this.bus.publish(envelope, options.replayMode);
        cursor = envelope.occurredAt;
      }
    }

    this.logger.info("Replay by type completed", {
      tenantId: options.tenantId,
      eventType: options.eventType,
      replayMode: options.replayMode,
    });
  }
}
