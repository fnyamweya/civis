import type { EventEnvelope } from "../types/event-envelope.js";
import type { EventBus, Logger, ProjectionContext } from "../types/interfaces.js";
export declare class InProcessEventBus implements EventBus {
    private readonly logger;
    private readonly handlers;
    constructor(logger: Logger);
    registerHandler<TPayload>(eventType: string, handler: (envelope: EventEnvelope<TPayload>, context: ProjectionContext) => Promise<void>, options?: {
        readonly isProjection?: boolean;
        readonly allowWrites?: boolean;
    }): void;
    publish<TPayload>(envelope: EventEnvelope<TPayload>, replayMode: boolean): Promise<void>;
}
//# sourceMappingURL=in-process-event-bus.d.ts.map