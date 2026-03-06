export type JsonValue = null | boolean | number | string | JsonValue[] | {
    [key: string]: JsonValue;
};
export declare function canonicalizeJson(value: JsonValue): string;
//# sourceMappingURL=canonical-json.d.ts.map