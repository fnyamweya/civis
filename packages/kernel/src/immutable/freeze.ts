/**
 * Deep immutability utilities.
 * All domain objects should be frozen.
 */

export function deepFreeze<T>(obj: T): Readonly<T> {
  if (obj === null || obj === undefined) {
    return obj;
  }

  if (typeof obj !== "object") {
    return obj;
  }

  // Already frozen
  if (Object.isFrozen(obj)) {
    return obj as Readonly<T>;
  }

  // Handle arrays
  if (Array.isArray(obj)) {
    obj.forEach((item, index) => {
      (obj as unknown[])[index] = deepFreeze(item);
    });
    return Object.freeze(obj) as Readonly<T>;
  }

  // Handle Maps
  if (obj instanceof Map) {
    return obj as Readonly<T>; // Maps can't be frozen, but we can make them readonly via type
  }

  // Handle Sets
  if (obj instanceof Set) {
    return obj as Readonly<T>;
  }

  // Handle Dates
  if (obj instanceof Date) {
    return obj as Readonly<T>;
  }

  // Handle plain objects
  const keys = Object.keys(obj) as (keyof T)[];
  for (const key of keys) {
    const value = obj[key];
    if (typeof value === "object" && value !== null) {
      (obj as Record<keyof T, unknown>)[key] = deepFreeze(value);
    }
  }

  return Object.freeze(obj) as Readonly<T>;
}

/**
 * Creates a shallow copy with updates, then freezes.
 * Use for immutable updates.
 */
export function update<T extends object>(obj: Readonly<T>, updates: Partial<T>): Readonly<T> {
  return deepFreeze({ ...obj, ...updates });
}

/**
 * Creates a deep clone. Use sparingly - prefer structural sharing.
 */
export function deepClone<T>(obj: T): T {
  if (obj === null || obj === undefined) {
    return obj;
  }

  if (typeof obj !== "object") {
    return obj;
  }

  if (Array.isArray(obj)) {
    return obj.map((item) => deepClone(item)) as T;
  }

  if (obj instanceof Date) {
    return new Date(obj.getTime()) as T;
  }

  if (obj instanceof Map) {
    const cloned = new Map();
    obj.forEach((value, key) => {
      cloned.set(deepClone(key), deepClone(value));
    });
    return cloned as T;
  }

  if (obj instanceof Set) {
    const cloned = new Set();
    obj.forEach((value) => {
      cloned.add(deepClone(value));
    });
    return cloned as T;
  }

  const cloned = {} as T;
  for (const key of Object.keys(obj) as (keyof T)[]) {
    cloned[key] = deepClone(obj[key]);
  }
  return cloned;
}
