/**
 * Result type for typed error handling.
 * No exceptions in business logic - all errors are explicit.
 */
// Constructors
export function Ok(value) {
    return Object.freeze({ ok: true, value });
}
export function Err(error) {
    return Object.freeze({ ok: false, error });
}
// Type guards
export function isOk(result) {
    return result.ok;
}
export function isErr(result) {
    return !result.ok;
}
// Utility functions
export function map(result, fn) {
    if (result.ok) {
        return Ok(fn(result.value));
    }
    return result;
}
export function mapErr(result, fn) {
    if (!result.ok) {
        return Err(fn(result.error));
    }
    return result;
}
export function flatMap(result, fn) {
    if (result.ok) {
        return fn(result.value);
    }
    return result;
}
export function unwrapOr(result, defaultValue) {
    if (result.ok) {
        return result.value;
    }
    return defaultValue;
}
export function match(result, handlers) {
    if (result.ok) {
        return handlers.ok(result.value);
    }
    return handlers.err(result.error);
}
// Combine multiple results
export function combine(results) {
    const values = [];
    for (const result of results) {
        if (!result.ok) {
            return result;
        }
        values.push(result.value);
    }
    return Ok(Object.freeze(values));
}
// Async support
export async function fromPromise(promise, errorMapper) {
    try {
        const value = await promise;
        return Ok(value);
    }
    catch (error) {
        return Err(errorMapper(error));
    }
}
//# sourceMappingURL=result.js.map