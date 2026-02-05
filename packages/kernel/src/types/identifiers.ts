import { z } from "zod";
import type { Brand } from "./branded.js";

// Branded identifier types
export type TenantId = Brand<string, "TenantId">;
export type UserId = Brand<string, "UserId">;
export type EventId = Brand<string, "EventId">;
export type CorrelationId = Brand<string, "CorrelationId">;
export type AuditEntryId = Brand<string, "AuditEntryId">;

// Zod schemas with branding
export const TenantIdSchema = z.string().uuid().transform((val): TenantId => val as TenantId);
export const UserIdSchema = z.string().uuid().transform((val): UserId => val as UserId);
export const EventIdSchema = z.string().uuid().transform((val): EventId => val as EventId);
export const CorrelationIdSchema = z
  .string()
  .uuid()
  .transform((val): CorrelationId => val as CorrelationId);
export const AuditEntryIdSchema = z
  .string()
  .uuid()
  .transform((val): AuditEntryId => val as AuditEntryId);

// Helper to generate IDs
export function generateId(): string {
  return crypto.randomUUID();
}

export function generateTenantId(): TenantId {
  return generateId() as TenantId;
}

export function generateUserId(): UserId {
  return generateId() as UserId;
}

export function generateEventId(): EventId {
  return generateId() as EventId;
}

export function generateCorrelationId(): CorrelationId {
  return generateId() as CorrelationId;
}
