export function sql(strings, ...values) {
    let text = "";
    for (let i = 0; i < strings.length; i += 1) {
        text += strings[i];
        if (i < values.length) {
            text += `$${i + 1}`;
        }
    }
    return { text, values };
}
//# sourceMappingURL=query.js.map