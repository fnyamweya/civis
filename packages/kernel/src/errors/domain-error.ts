/**
 * Base domain error types.
 * All domain errors are data, not exceptions.
 */

export interface DomainErrorBase {
  readonly code: string;
  readonly message: string;
  readonly details?: Record<string, unknown>;
}

// Common error types
export interface NotFoundError extends DomainErrorBase {
  readonly code: "NOT_FOUND";
  readonly entityType: string;
  readonly entityId: string;
}

export interface ValidationError extends DomainErrorBase {
  readonly code: "VALIDATION_ERROR";
  readonly violations: readonly ValidationViolation[];
}

export interface ValidationViolation {
  readonly field: string;
  readonly message: string;
  readonly code: string;
}

export interface ConflictError extends DomainErrorBase {
  readonly code: "CONFLICT";
  readonly conflictType: string;
}

export interface UnauthorizedError extends DomainErrorBase {
  readonly code: "UNAUTHORIZED";
  readonly reason: string;
}

export interface ForbiddenError extends DomainErrorBase {
  readonly code: "FORBIDDEN";
  readonly requiredPermission: string;
}

export interface InvariantViolationError extends DomainErrorBase {
  readonly code: "INVARIANT_VIOLATION";
  readonly invariant: string;
}

// Union of all domain errors
export type DomainError =
  | NotFoundError
  | ValidationError
  | ConflictError
  | UnauthorizedError
  | ForbiddenError
  | InvariantViolationError;

// Error constructors
export function notFound(entityType: string, entityId: string): NotFoundError {
  return Object.freeze({
    code: "NOT_FOUND",
    message: `${entityType} with id '${entityId}' not found`,
    entityType,
    entityId,
  });
}

export function validationError(violations: readonly ValidationViolation[]): ValidationError {
  return Object.freeze({
    code: "VALIDATION_ERROR",
    message: `Validation failed: ${violations.map((v) => v.message).join(", ")}`,
    violations,
  });
}

export function conflict(conflictType: string, message: string): ConflictError {
  return Object.freeze({
    code: "CONFLICT",
    message,
    conflictType,
  });
}

export function unauthorized(reason: string): UnauthorizedError {
  return Object.freeze({
    code: "UNAUTHORIZED",
    message: `Unauthorized: ${reason}`,
    reason,
  });
}

export function forbidden(requiredPermission: string): ForbiddenError {
  return Object.freeze({
    code: "FORBIDDEN",
    message: `Forbidden: requires permission '${requiredPermission}'`,
    requiredPermission,
  });
}

export function invariantViolation(invariant: string, message: string): InvariantViolationError {
  return Object.freeze({
    code: "INVARIANT_VIOLATION",
    message,
    invariant,
  });
}
