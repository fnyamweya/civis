import * as DecimalImport from "decimal.js";
import { type Result, Ok, Err } from "../types/result.js";

type DecimalConstructor = typeof import("decimal.js").default;
type DecimalInstance = InstanceType<DecimalConstructor>;

const Decimal = ("default" in DecimalImport ? DecimalImport.default : DecimalImport) as DecimalConstructor;

// Configure Decimal globally for determinism
Decimal.set({
  precision: 50,
  rounding: Decimal.ROUND_HALF_EVEN, // Banker's rounding - deterministic
  toExpNeg: -50,
  toExpPos: 50,
  modulo: Decimal.EUCLID,
});

export type DecimalError = "INVALID_DECIMAL" | "DIVISION_BY_ZERO" | "OVERFLOW";

/**
 * Type-safe, immutable wrapper around Decimal.js
 * All operations return new instances - no mutation
 */
export class SafeDecimal {
  private readonly value: DecimalInstance;

  private constructor(value: DecimalInstance) {
    this.value = value;
    Object.freeze(this);
  }

  static fromString(s: string): Result<SafeDecimal, DecimalError> {
    try {
      const trimmed = s.trim();
      if (trimmed === "") {
        return Err("INVALID_DECIMAL");
      }
      const d = new Decimal(trimmed);
      if (!d.isFinite()) {
        return Err("OVERFLOW");
      }
      return Ok(new SafeDecimal(d));
    } catch {
      return Err("INVALID_DECIMAL");
    }
  }

  static fromNumber(n: number): Result<SafeDecimal, DecimalError> {
    if (!Number.isFinite(n)) {
      return Err("INVALID_DECIMAL");
    }
    return Ok(new SafeDecimal(new Decimal(n)));
  }

  static zero(): SafeDecimal {
    return new SafeDecimal(new Decimal(0));
  }

  static one(): SafeDecimal {
    return new SafeDecimal(new Decimal(1));
  }

  // Arithmetic operations - all return new instances
  plus(other: SafeDecimal): SafeDecimal {
    return new SafeDecimal(this.value.plus(other.value));
  }

  minus(other: SafeDecimal): SafeDecimal {
    return new SafeDecimal(this.value.minus(other.value));
  }

  times(other: SafeDecimal): SafeDecimal {
    return new SafeDecimal(this.value.times(other.value));
  }

  dividedBy(other: SafeDecimal): Result<SafeDecimal, DecimalError> {
    if (other.value.isZero()) {
      return Err("DIVISION_BY_ZERO");
    }
    return Ok(new SafeDecimal(this.value.dividedBy(other.value)));
  }

  // Comparison
  equals(other: SafeDecimal): boolean {
    return this.value.equals(other.value);
  }

  lessThan(other: SafeDecimal): boolean {
    return this.value.lessThan(other.value);
  }

  lessThanOrEqual(other: SafeDecimal): boolean {
    return this.value.lessThanOrEqualTo(other.value);
  }

  greaterThan(other: SafeDecimal): boolean {
    return this.value.greaterThan(other.value);
  }

  greaterThanOrEqual(other: SafeDecimal): boolean {
    return this.value.greaterThanOrEqualTo(other.value);
  }

  isZero(): boolean {
    return this.value.isZero();
  }

  isPositive(): boolean {
    return this.value.isPositive();
  }

  isNegative(): boolean {
    return this.value.isNegative();
  }

  // Conversion - exact string representation
  toString(): string {
    return this.value.toFixed();
  }

  toFixed(decimalPlaces: number): string {
    return this.value.toFixed(decimalPlaces);
  }

  // For JSON serialization
  toJSON(): string {
    return this.toString();
  }
}
