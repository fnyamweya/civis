export interface SqlQuery {
    readonly text: string;
    readonly values: readonly unknown[];
}
export declare function sql(strings: TemplateStringsArray, ...values: readonly unknown[]): SqlQuery;
//# sourceMappingURL=query.d.ts.map