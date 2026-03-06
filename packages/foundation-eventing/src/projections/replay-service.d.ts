import type { EventStore, Logger, ReplayService, EventBus } from "../types/interfaces.js";
export declare class DefaultReplayService implements ReplayService {
    private readonly store;
    private readonly bus;
    private readonly logger;
    constructor(store: EventStore, bus: EventBus, logger: Logger);
    replayStream(options: {
        tenantId: string;
        streamId: string;
        replayMode: boolean;
    }): Promise<void>;
    replayByType(options: {
        tenantId: string;
        eventType: string;
        replayMode: boolean;
    }): Promise<void>;
}
//# sourceMappingURL=replay-service.d.ts.map