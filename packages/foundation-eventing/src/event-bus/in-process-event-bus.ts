import type { EventEnvelope } from "../types/event-envelope.js";
import type { EventBus, Logger, ProjectionContext } from "../types/interfaces.js";
import { DefaultProjectionContext } from "./context.js";

interface HandlerEntry<TPayload> {
  readonly handler: (envelope: EventEnvelope<TPayload>, context: ProjectionContext) => Promise<void>;
  readonly isProjection: boolean;
  readonly allowWrites: boolean;
}

export class InProcessEventBus implements EventBus {
  private readonly handlers = new Map<string, HandlerEntry<unknown>[]>();

  constructor(private readonly logger: Logger) {}

  registerHandler<TPayload>(
    eventType: string,
    handler: (envelope: EventEnvelope<TPayload>, context: ProjectionContext) => Promise<void>,
    options: { readonly isProjection?: boolean; readonly allowWrites?: boolean } = {}
  ): void {
    const list = this.handlers.get(eventType) ?? [];
    list.push({
      handler: handler as HandlerEntry<unknown>["handler"],
      isProjection: options.isProjection ?? false,
      allowWrites: options.allowWrites ?? false,
    });
    this.handlers.set(eventType, list);
  }

  async publish<TPayload>(envelope: EventEnvelope<TPayload>, replayMode: boolean): Promise<void> {
    const list = this.handlers.get(envelope.eventType) ?? [];
    if (list.length === 0) {
      return;
    }

    for (const entry of list) {
      const context = new DefaultProjectionContext(replayMode, entry.allowWrites);
      try {
        await entry.handler(envelope, context);
      } catch (error) {
        this.logger.error("Event handler failed", {
          eventType: envelope.eventType,
          eventId: envelope.eventId,
          replayMode,
          isProjection: entry.isProjection,
          error: error instanceof Error ? error.message : "unknown",
        });
        throw error;
      }
    }
  }
}
