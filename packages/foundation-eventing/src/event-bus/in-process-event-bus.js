import { DefaultProjectionContext } from "./context.js";
export class InProcessEventBus {
    logger;
    handlers = new Map();
    constructor(logger) {
        this.logger = logger;
    }
    registerHandler(eventType, handler, options = {}) {
        const list = this.handlers.get(eventType) ?? [];
        list.push({
            handler: handler,
            isProjection: options.isProjection ?? false,
            allowWrites: options.allowWrites ?? false,
        });
        this.handlers.set(eventType, list);
    }
    async publish(envelope, replayMode) {
        const list = this.handlers.get(envelope.eventType) ?? [];
        if (list.length === 0) {
            return;
        }
        for (const entry of list) {
            const context = new DefaultProjectionContext(replayMode, entry.allowWrites);
            try {
                await entry.handler(envelope, context);
            }
            catch (error) {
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
//# sourceMappingURL=in-process-event-bus.js.map