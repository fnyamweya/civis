/**
 * Branded types for compile-time type safety.
 * Prevents accidental mixing of different ID types.
 */

declare const brand: unique symbol;

export type Brand<T, TBrand extends string> = T & { readonly [brand]: TBrand };

/**
 * Creates a branded type constructor
 */
export function createBrand<T, TBrand extends string>(): {
  create: (value: T) => Brand<T, TBrand>;
  is: (value: unknown) => value is Brand<T, TBrand>;
} {
  return {
    create: (value: T): Brand<T, TBrand> => value as Brand<T, TBrand>,
    is: (value: unknown): value is Brand<T, TBrand> => typeof value === typeof ({} as T),
  };
}
