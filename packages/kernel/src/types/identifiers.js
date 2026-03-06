import { z } from "zod";
// Zod schemas with branding
export const TenantIdSchema = z.string().uuid().transform((val) => val);
export const UserIdSchema = z.string().uuid().transform((val) => val);
export const EventIdSchema = z.string().uuid().transform((val) => val);
export const CorrelationIdSchema = z
    .string()
    .uuid()
    .transform((val) => val);
export const AuditEntryIdSchema = z
    .string()
    .uuid()
    .transform((val) => val);
// Helper to generate IDs
export function generateId() {
    return crypto.randomUUID();
}
export function generateTenantId() {
    return generateId();
}
export function generateUserId() {
    return generateId();
}
export function generateEventId() {
    return generateId();
}
export function generateCorrelationId() {
    return generateId();
}
//# sourceMappingURL=identifiers.js.map