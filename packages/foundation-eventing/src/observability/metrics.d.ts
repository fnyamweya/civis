import type { Metrics } from "../types/interfaces.js";
export declare class InMemoryMetrics implements Metrics {
    private readonly counters;
    private readonly gauges;
    private readonly histograms;
    incrementCounter(name: string, labels?: Record<string, string>): void;
    setGauge(name: string, value: number, labels?: Record<string, string>): void;
    observeHistogram(name: string, value: number, labels?: Record<string, string>): void;
    getCounter(name: string, labels?: Record<string, string>): number;
    getGauge(name: string, labels?: Record<string, string>): number;
    getHistogram(name: string, labels?: Record<string, string>): readonly number[];
    private key;
}
//# sourceMappingURL=metrics.d.ts.map