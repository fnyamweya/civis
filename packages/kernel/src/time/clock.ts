/**
 * Clock abstraction for testability.
 * Production uses real time, tests use fixed/controllable time.
 */

export interface Clock {
  now(): Date;
  timestamp(): string; // ISO 8601
}

export class SystemClock implements Clock {
  now(): Date {
    return new Date();
  }

  timestamp(): string {
    return this.now().toISOString();
  }
}

export class FixedClock implements Clock {
  constructor(private readonly fixedTime: Date) {
    Object.freeze(this);
  }

  now(): Date {
    return new Date(this.fixedTime.getTime());
  }

  timestamp(): string {
    return this.fixedTime.toISOString();
  }

  static at(isoString: string): FixedClock {
    return new FixedClock(new Date(isoString));
  }
}

export class ControllableClock implements Clock {
  private currentTime: Date;

  constructor(initialTime: Date = new Date()) {
    this.currentTime = initialTime;
  }

  now(): Date {
    return new Date(this.currentTime.getTime());
  }

  timestamp(): string {
    return this.currentTime.toISOString();
  }

  advance(milliseconds: number): void {
    this.currentTime = new Date(this.currentTime.getTime() + milliseconds);
  }

  advanceMinutes(minutes: number): void {
    this.advance(minutes * 60 * 1000);
  }

  advanceHours(hours: number): void {
    this.advance(hours * 60 * 60 * 1000);
  }

  advanceDays(days: number): void {
    this.advance(days * 24 * 60 * 60 * 1000);
  }

  setTime(time: Date): void {
    this.currentTime = new Date(time.getTime());
  }
}

// Singleton for production use
export const systemClock: Clock = new SystemClock();
