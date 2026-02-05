import { z, type ZodSchema, type ZodError } from "zod";
import { type Result, Ok, Err } from "../types/result.js";
import { type ValidationError, type ValidationViolation, validationError } from "../errors/domain-error.js";
import { deepFreeze } from "../immutable/freeze.js";

/**
 * Validates data at boundaries (API, DB, events).
 * Returns frozen, immutable validated data.
 */
export function validate<T>(schema: ZodSchema<T>, data: unknown): Result<Readonly<T>, ValidationError> {
  const result = schema.safeParse(data);

  if (!result.success) {
    const violations = mapZodErrors(result.error);
    return Err(validationError(violations));
  }

  return Ok(deepFreeze(result.data));
}

/**
 * Validates and throws on failure - use ONLY at API boundaries
 * where we convert to HTTP errors anyway.
 */
export function validateOrThrow<T>(schema: ZodSchema<T>, data: unknown): Readonly<T> {
  const result = validate(schema, data);
  if (!result.ok) {
    throw new BoundaryValidationError(result.error);
  }
  return result.value;
}

function mapZodErrors(error: ZodError): readonly ValidationViolation[] {
  return Object.freeze(
    error.errors.map((e) =>
      Object.freeze({
        field: e.path.join("."),
        message: e.message,
        code: e.code,
      })
    )
  );
}

/**
 * Exception for boundary validation - caught by error middleware
 */
export class BoundaryValidationError extends Error {
  public readonly validationError: ValidationError;

  constructor(validationError: ValidationError) {
    super(validationError.message);
    this.name = "BoundaryValidationError";
    this.validationError = validationError;
    Object.freeze(this);
  }
}

// Re-export zod for convenience
export { z };
