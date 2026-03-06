function sortObjectKeys(obj) {
    const sortedKeys = Object.keys(obj).sort();
    const result = {};
    for (const key of sortedKeys) {
        const value = obj[key];
        if (value === undefined) {
            continue;
        }
        result[key] = canonicalizeValue(value);
    }
    return result;
}
function canonicalizeValue(value) {
    if (value === null)
        return null;
    if (Array.isArray(value)) {
        return value.map((item) => canonicalizeValue(item));
    }
    if (typeof value === "object") {
        return sortObjectKeys(value);
    }
    return value;
}
export function canonicalizeJson(value) {
    const canonical = canonicalizeValue(value);
    return JSON.stringify(canonical);
}
//# sourceMappingURL=canonical-json.js.map