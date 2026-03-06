/**
 * Result type for typed error handling.
 * No exceptions in business logic - all errors are explicit.
 */
export type Result<T, E> = {
    readonly ok: true;
    readonly value: T;
} | {
    readonly ok: false;
    readonly error: E;
};
export declare function Ok<T>(value: T): Result<T, never>;
export declare function Err<E>(error: E): Result<never, E>;
export declare function isOk<T, E>(result: Result<T, E>): result is {
    readonly ok: true;
    readonly value: T;
};
export declare function isErr<T, E>(result: Result<T, E>): result is {
    readonly ok: false;
    readonly error: E;
};
export declare function map<T, U, E>(result: Result<T, E>, fn: (value: T) => U): Result<U, E>;
export declare function mapErr<T, E, F>(result: Result<T, E>, fn: (error: E) => F): Result<T, F>;
export declare function flatMap<T, U, E>(result: Result<T, E>, fn: (value: T) => Result<U, E>): Result<U, E>;
export declare function unwrapOr<T, E>(result: Result<T, E>, defaultValue: T): T;
export declare function match<T, E, U>(result: Result<T, E>, handlers: {
    ok: (value: T) => U;
    err: (error: E) => U;
}): U;
export declare function combine<T, E>(results: ReadonlyArray<Result<T, E>>): Result<readonly T[], E>;
export declare function fromPromise<T, E = unknown>(promise: Promise<T>, errorMapper: (error: unknown) => E): Promise<Result<T, E>>;
//# sourceMappingURL=result.d.ts.map