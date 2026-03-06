export class DefaultProjectionContext {
    replayMode;
    allowWrites;
    constructor(replayMode, allowWrites) {
        this.replayMode = replayMode;
        this.allowWrites = allowWrites;
        Object.freeze(this);
    }
    assertWritesAllowed() {
        if (!this.allowWrites) {
            throw new Error("Projection writes are not allowed in this context");
        }
    }
}
//# sourceMappingURL=context.js.map