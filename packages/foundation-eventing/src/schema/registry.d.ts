import { type Result } from "@juris/kernel/types";
import type { SchemaRegistry } from "../types/interfaces.js";
export declare class JsonSchemaRegistry implements SchemaRegistry {
    private readonly ajv;
    private readonly schemas;
    constructor();
    register(eventType: string, eventVersion: number, schema: object): void;
    validate<TPayload>(eventType: string, eventVersion: number, payload: TPayload): Result<TPayload, string>;
    checkCompatibility(eventType: string, newVersion: number, schema: object): Result<true, string>;
}
//# sourceMappingURL=registry.d.ts.map