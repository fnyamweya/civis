export class DefaultReplayService {
    store;
    bus;
    logger;
    constructor(store, bus, logger) {
        this.store = store;
        this.bus = bus;
        this.logger = logger;
    }
    async replayStream(options) {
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
    async replayByType(options) {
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
//# sourceMappingURL=replay-service.js.map