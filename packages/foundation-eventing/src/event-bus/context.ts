import type { ProjectionContext } from "../types/interfaces.js";

export class DefaultProjectionContext implements ProjectionContext {
  constructor(
    public readonly replayMode: boolean,
    public readonly allowWrites: boolean
  ) {
    Object.freeze(this);
  }

  assertWritesAllowed(): void {
    if (!this.allowWrites) {
      throw new Error("Projection writes are not allowed in this context");
    }
  }
}
