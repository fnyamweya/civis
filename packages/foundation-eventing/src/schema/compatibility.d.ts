interface JsonSchema {
    readonly required?: readonly string[];
    readonly properties?: Record<string, {
        readonly type?: string;
    }>;
}
export declare function isBackwardCompatible(previous: JsonSchema, next: JsonSchema): boolean;
export {};
//# sourceMappingURL=compatibility.d.ts.map