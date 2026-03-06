function requiredSet(schema) {
    return new Set(schema.required ?? []);
}
export function isBackwardCompatible(previous, next) {
    const prevRequired = requiredSet(previous);
    const nextRequired = requiredSet(next);
    for (const field of nextRequired) {
        if (!prevRequired.has(field)) {
            return false;
        }
    }
    const prevProperties = previous.properties ?? {};
    const nextProperties = next.properties ?? {};
    for (const [key, prevProp] of Object.entries(prevProperties)) {
        const nextProp = nextProperties[key];
        if (!nextProp)
            continue;
        if (prevProp.type && nextProp.type && prevProp.type !== nextProp.type) {
            return false;
        }
    }
    return true;
}
//# sourceMappingURL=compatibility.js.map