import type { Metrics } from "../types/interfaces.js";

export class InMemoryMetrics implements Metrics {
  private readonly counters = new Map<string, number>();
  private readonly gauges = new Map<string, number>();
  private readonly histograms = new Map<string, number[]>();

  incrementCounter(name: string, labels: Record<string, string> = {}): void {
    const key = this.key(name, labels);
    const value = this.counters.get(key) ?? 0;
    this.counters.set(key, value + 1);
  }

  setGauge(name: string, value: number, labels: Record<string, string> = {}): void {
    const key = this.key(name, labels);
    this.gauges.set(key, value);
  }

  observeHistogram(name: string, value: number, labels: Record<string, string> = {}): void {
    const key = this.key(name, labels);
    const existing = this.histograms.get(key) ?? [];
    existing.push(value);
    this.histograms.set(key, existing);
  }

  getCounter(name: string, labels: Record<string, string> = {}): number {
    return this.counters.get(this.key(name, labels)) ?? 0;
  }

  getGauge(name: string, labels: Record<string, string> = {}): number {
    return this.gauges.get(this.key(name, labels)) ?? 0;
  }

  getHistogram(name: string, labels: Record<string, string> = {}): readonly number[] {
    return this.histograms.get(this.key(name, labels)) ?? [];
  }

  private key(name: string, labels: Record<string, string>): string {
    const suffix = Object.keys(labels)
      .sort()
      .map((k) => `${k}:${labels[k]}`)
      .join("|");
    return suffix.length > 0 ? `${name}|${suffix}` : name;
  }
}
