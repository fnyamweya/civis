import { z } from "zod";
import type { Brand } from "./branded.js";
export type TenantId = Brand<string, "TenantId">;
export type UserId = Brand<string, "UserId">;
export type EventId = Brand<string, "EventId">;
export type CorrelationId = Brand<string, "CorrelationId">;
export type AuditEntryId = Brand<string, "AuditEntryId">;
export declare const TenantIdSchema: z.ZodEffects<z.ZodString, TenantId, string>;
export declare const UserIdSchema: z.ZodEffects<z.ZodString, UserId, string>;
export declare const EventIdSchema: z.ZodEffects<z.ZodString, EventId, string>;
export declare const CorrelationIdSchema: z.ZodEffects<z.ZodString, CorrelationId, string>;
export declare const AuditEntryIdSchema: z.ZodEffects<z.ZodString, AuditEntryId, string>;
export declare function generateId(): string;
export declare function generateTenantId(): TenantId;
export declare function generateUserId(): UserId;
export declare function generateEventId(): EventId;
export declare function generateCorrelationId(): CorrelationId;
//# sourceMappingURL=identifiers.d.ts.map