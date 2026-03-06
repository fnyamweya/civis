/**
 * Branded types for compile-time type safety.
 * Prevents accidental mixing of different ID types.
 */
/**
 * Creates a branded type constructor
 */
export function createBrand() {
    return {
        create: (value) => value,
        is: (value) => typeof value === typeof {},
    };
}
//# sourceMappingURL=branded.js.map