export class InMemoryMetrics {
    counters = new Map();
    gauges = new Map();
    histograms = new Map();
    incrementCounter(name, labels = {}) {
        const key = this.key(name, labels);
        const value = this.counters.get(key) ?? 0;
        this.counters.set(key, value + 1);
    }
    setGauge(name, value, labels = {}) {
        const key = this.key(name, labels);
        this.gauges.set(key, value);
    }
    observeHistogram(name, value, labels = {}) {
        const key = this.key(name, labels);
        const existing = this.histograms.get(key) ?? [];
        existing.push(value);
        this.histograms.set(key, existing);
    }
    getCounter(name, labels = {}) {
        return this.counters.get(this.key(name, labels)) ?? 0;
    }
    getGauge(name, labels = {}) {
        return this.gauges.get(this.key(name, labels)) ?? 0;
    }
    getHistogram(name, labels = {}) {
        return this.histograms.get(this.key(name, labels)) ?? [];
    }
    key(name, labels) {
        const suffix = Object.keys(labels)
            .sort()
            .map((k) => `${k}:${labels[k]}`)
            .join("|");
        return suffix.length > 0 ? `${name}|${suffix}` : name;
    }
}
//# sourceMappingURL=metrics.js.map