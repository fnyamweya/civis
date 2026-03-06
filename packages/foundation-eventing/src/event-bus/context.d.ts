import type { ProjectionContext } from "../types/interfaces.js";
export declare class DefaultProjectionContext implements ProjectionContext {
    readonly replayMode: boolean;
    readonly allowWrites: boolean;
    constructor(replayMode: boolean, allowWrites: boolean);
    assertWritesAllowed(): void;
}
//# sourceMappingURL=context.d.ts.map