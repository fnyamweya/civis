export type JsonValue =
  | null
  | boolean
  | number
  | string
  | JsonValue[]
  | { [key: string]: JsonValue };

function sortObjectKeys(obj: { [key: string]: JsonValue }): { [key: string]: JsonValue } {
  const sortedKeys = Object.keys(obj).sort();
  const result: { [key: string]: JsonValue } = {};
  for (const key of sortedKeys) {
    const value = obj[key];
    if (value === undefined) {
      continue;
    }
    result[key] = canonicalizeValue(value);
  }
  return result;
}

function canonicalizeValue(value: JsonValue): JsonValue {
  if (value === null) return null;
  if (Array.isArray(value)) {
    return value.map((item) => canonicalizeValue(item));
  }
  if (typeof value === "object") {
    return sortObjectKeys(value as { [key: string]: JsonValue });
  }
  return value;
}

export function canonicalizeJson(value: JsonValue): string {
  const canonical = canonicalizeValue(value);
  return JSON.stringify(canonical);
}
